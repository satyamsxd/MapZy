const pool = require("../db");

// Get leaderboard data
exports.getLeaderboard = async (req, res) => {
  try {
    const { period = 'monthly', limit = 10, area_type = 'city' } = req.query;
    
    // Validate period
    const validPeriods = ['daily', 'weekly', 'monthly', 'yearly'];
    if (!validPeriods.includes(period)) {
      return res.status(400).json({ error: 'Invalid period' });
    }
    
    // Calculate date ranges based on period
    let periodStart, periodEnd;
    const now = new Date();
    
    switch (period) {
      case 'daily':
        periodStart = new Date(now.setHours(0, 0, 0, 0));
        periodEnd = new Date(now.setHours(23, 59, 59, 999));
        break;
      case 'weekly':
        const day = now.getDay();
        const diff = now.getDate() - day + (day === 0 ? -6 : 1);
        periodStart = new Date(now.setDate(diff));
        periodStart.setHours(0, 0, 0, 0);
        periodEnd = new Date(periodStart);
        periodEnd.setDate(periodStart.getDate() + 6);
        periodEnd.setHours(23, 59, 59, 999);
        break;
      case 'monthly':
        periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
        periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        periodEnd.setHours(23, 59, 59, 999);
        break;
      case 'yearly':
        periodStart = new Date(now.getFullYear(), 0, 1);
        periodEnd = new Date(now.getFullYear(), 11, 31);
        periodEnd.setHours(23, 59, 59, 999);
        break;
    }
    
    // Get leaderboard data
    const query = `
      WITH area_stats AS (
        SELECT 
          a.id as area_id,
          a.area_name,
          a.area_type,
          a.population,
          COUNT(DISTINCT u.id) as admin_count,
          COUNT(c.id) as total_complaints,
          COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) as resolved_complaints,
          COUNT(CASE WHEN c.status = 'PENDING' THEN 1 END) as pending_complaints,
          COUNT(CASE WHEN c.severity >= 4 THEN 1 END) as high_priority_complaints,
          COUNT(CASE WHEN c.status = 'PENDING' AND c.created_at < NOW() - INTERVAL '7 days' THEN 1 END) as sla_breached,
          AVG(
            CASE WHEN c.status = 'RESOLVED' 
            THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
            END
          ) as avg_resolution_hours
        FROM admin_areas a
        LEFT JOIN users u ON a.id = u.admin_area_id AND u.role = 'ADMIN'
        LEFT JOIN complaints c ON u.id = c.user_id
          AND c.created_at BETWEEN $1 AND $2
        WHERE a.area_type = $3
        GROUP BY a.id, a.area_name, a.area_type, a.population
      ),
      ranked_areas AS (
        SELECT *,
          -- Calculate performance score (0-100)
          CASE 
            WHEN total_complaints > 0 THEN
              -- Resolution Rate (40 points)
              (resolved_complaints * 40.0 / total_complaints) +
              -- Avg Resolution Time (30 points)
              COALESCE(
                CASE 
                  WHEN avg_resolution_hours <= 24 THEN 30
                  WHEN avg_resolution_hours <= 168 THEN (30 * (168 - avg_resolution_hours) / 144)
                  ELSE 5
                END, 0
              ) +
              -- SLA Adherence (20 points)
              (20 * (1.0 - sla_breached::DECIMAL / NULLIF(total_complaints, 0))) +
              -- High Priority Handling (10 points)
              (CASE WHEN high_priority_complaints > 0 THEN 10 ELSE 0 END)
            ELSE 0
          END as performance_score
        FROM area_stats
      )
      SELECT 
        area_id,
        area_name,
        area_type,
        population,
        admin_count,
        total_complaints,
        resolved_complaints,
        pending_complaints,
        high_priority_complaints,
        sla_breached,
        ROUND(COALESCE(avg_resolution_hours, 0)::numeric, 1) as avg_resolution_hours,
        ROUND(performance_score::numeric, 1) as performance_score,
        ROW_NUMBER() OVER (ORDER BY performance_score DESC) as rank,
        CASE 
          WHEN total_complaints > 0 
          THEN ROUND((resolved_complaints * 100.0 / total_complaints)::numeric, 1)
          ELSE 0 
        END as resolution_rate,
        CASE 
          WHEN performance_score >= 90 THEN '🏆 Excellent'
          WHEN performance_score >= 75 THEN '👍 Good'
          WHEN performance_score >= 60 THEN '⚠️ Needs Improvement'
          ELSE '🚨 Critical Attention Needed'
        END as performance_category
      FROM ranked_areas
      ORDER BY performance_score DESC
      LIMIT $4
    `;
    
    const result = await pool.query(query, [
      periodStart.toISOString(),
      periodEnd.toISOString(),
      area_type,
      parseInt(limit)
    ]);
    
    // Get statistics for the period
    const statsQuery = `
      SELECT 
        COUNT(DISTINCT a.id) as total_areas,
        SUM(s.total_complaints) as total_complaints,
        SUM(s.resolved_complaints) as total_resolved,
        AVG(s.performance_score) as avg_score
      FROM (
        SELECT 
          a.id,
          COUNT(c.id) as total_complaints,
          COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) as resolved_complaints,
          -- Calculate score for each area (same formula as above)
          CASE 
            WHEN COUNT(c.id) > 0 THEN
              (COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) * 40.0 / COUNT(c.id)) +
              COALESCE(
                CASE 
                  WHEN AVG(
                    CASE WHEN c.status = 'RESOLVED' 
                    THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                    END
                  ) <= 24 THEN 30
                  WHEN AVG(
                    CASE WHEN c.status = 'RESOLVED' 
                    THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                    END
                  ) <= 168 THEN (30 * (168 - AVG(
                    CASE WHEN c.status = 'RESOLVED' 
                    THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                    END
                  )) / 144)
                  ELSE 5
                END, 0
              ) +
              (20 * (1.0 - COUNT(CASE WHEN c.status = 'PENDING' AND c.created_at < NOW() - INTERVAL '7 days' THEN 1 END)::DECIMAL / NULLIF(COUNT(c.id), 0))) +
              (CASE WHEN COUNT(CASE WHEN c.severity >= 4 THEN 1 END) > 0 THEN 10 ELSE 0 END)
            ELSE 0
          END as performance_score
        FROM admin_areas a
        LEFT JOIN users u ON a.id = u.admin_area_id AND u.role = 'ADMIN'
        LEFT JOIN complaints c ON u.id = c.user_id
          AND c.created_at BETWEEN $1 AND $2
        WHERE a.area_type = $3
        GROUP BY a.id
      ) s
    `;
    
    const statsResult = await pool.query(statsQuery, [
      periodStart.toISOString(),
      periodEnd.toISOString(),
      area_type
    ]);
    
    res.json({
      period,
      period_start: periodStart,
      period_end: periodEnd,
      area_type,
      statistics: statsResult.rows[0] || {},
      leaderboard: result.rows,
      last_updated: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard', details: error.message });
  }
};

// Get admin's own area performance
exports.getMyAreaPerformance = async (req, res) => {
  try {
    const userId = req.user.userId;
    
    // Get admin's area
    const areaQuery = `
      SELECT a.* 
      FROM admin_areas a
      JOIN users u ON a.id = u.admin_area_id
      WHERE u.id = $1 AND u.role = 'ADMIN'
    `;
    
    const areaResult = await pool.query(areaQuery, [userId]);
    
    if (areaResult.rows.length === 0) {
      return res.status(404).json({ error: 'Admin area not found' });
    }
    
    const area = areaResult.rows[0];
    
    // Get area performance for current month
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);
    
    const performanceQuery = `
      SELECT 
        COUNT(c.id) as total_complaints,
        COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) as resolved_complaints,
        COUNT(CASE WHEN c.status = 'PENDING' THEN 1 END) as pending_complaints,
        COUNT(CASE WHEN c.severity >= 4 THEN 1 END) as high_priority_complaints,
        COUNT(CASE WHEN c.status = 'PENDING' AND c.created_at < NOW() - INTERVAL '7 days' THEN 1 END) as sla_breached,
        ROUND(AVG(
          CASE WHEN c.status = 'RESOLVED' 
          THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
          END
        )::numeric, 1) as avg_resolution_hours,
        ROUND((
          CASE 
            WHEN COUNT(c.id) > 0 
            THEN COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) * 100.0 / COUNT(c.id)
            ELSE 0 
          END
        )::numeric, 1) as resolution_rate
      FROM complaints c
      JOIN users u ON c.user_id = u.id
      WHERE u.admin_area_id = $1
        AND c.created_at BETWEEN $2 AND $3
    `;
    
    const performanceResult = await pool.query(performanceQuery, [
      area.id,
      monthStart.toISOString(),
      monthEnd.toISOString()
    ]);
    
    // Get rank in leaderboard
    const rankQuery = `
      WITH area_scores AS (
        SELECT 
          a.id,
          a.area_name,
          -- Calculate performance score
          CASE 
            WHEN COUNT(c.id) > 0 THEN
              (COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) * 40.0 / COUNT(c.id)) +
              COALESCE(
                CASE 
                  WHEN AVG(
                    CASE WHEN c.status = 'RESOLVED' 
                    THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                    END
                  ) <= 24 THEN 30
                  WHEN AVG(
                    CASE WHEN c.status = 'RESOLVED' 
                    THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                    END
                  ) <= 168 THEN (30 * (168 - AVG(
                    CASE WHEN c.status = 'RESOLVED' 
                    THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                    END
                  )) / 144)
                  ELSE 5
                END, 0
              ) +
              (20 * (1.0 - COUNT(CASE WHEN c.status = 'PENDING' AND c.created_at < NOW() - INTERVAL '7 days' THEN 1 END)::DECIMAL / NULLIF(COUNT(c.id), 0))) +
              (CASE WHEN COUNT(CASE WHEN c.severity >= 4 THEN 1 END) > 0 THEN 10 ELSE 0 END)
            ELSE 0
          END as performance_score
        FROM admin_areas a
        LEFT JOIN users u ON a.id = u.admin_area_id AND u.role = 'ADMIN'
        LEFT JOIN complaints c ON u.id = c.user_id
          AND c.created_at BETWEEN $1 AND $2
        WHERE a.area_type = $3
        GROUP BY a.id, a.area_name
      )
      SELECT 
        area_name,
        ROUND(performance_score::numeric, 1) as performance_score,
        ROW_NUMBER() OVER (ORDER BY performance_score DESC) as rank,
        COUNT(*) OVER () as total_areas
      FROM area_scores
      ORDER BY performance_score DESC
    `;
    
    const rankResult = await pool.query(rankQuery, [
      monthStart.toISOString(),
      monthEnd.toISOString(),
      area.area_type
    ]);
    
    const myRank = rankResult.rows.find(row => row.area_name === area.area_name);
    
    res.json({
      area,
      performance: performanceResult.rows[0] || {},
      rank: myRank || null,
      period: {
        start: monthStart,
        end: monthEnd,
        type: 'monthly'
      }
    });
    
  } catch (error) {
    console.error('Area performance error:', error);
    res.status(500).json({ error: 'Failed to fetch area performance', details: error.message });
  }
};

// Update leaderboard manually (admin only)
exports.updateLeaderboard = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Call the stored procedure
    await pool.query('CALL update_monthly_leaderboard()');
    
    res.json({ 
      success: true, 
      message: 'Leaderboard updated successfully',
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Update leaderboard error:', error);
    res.status(500).json({ error: 'Failed to update leaderboard', details: error.message });
  }
};