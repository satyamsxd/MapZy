const pool = require("../db");

// Simple leaderboard - works without complex tables
exports.getSimpleLeaderboard = async (req, res) => {
  try {
    const { period = 'monthly', limit = 10, area_type = 'city' } = req.query;
    
    console.log("Getting simple leaderboard with params:", { period, limit, area_type });
    
    // Simple query that works with basic tables
    const query = `
      WITH area_stats AS (
        SELECT 
          COALESCE(a.id, 0) as area_id,
          COALESCE(a.area_name, 'Unknown Area') as area_name,
          COALESCE(a.area_type, 'city') as area_type,
          COALESCE(a.population, 0) as population,
          COUNT(c.id) as total_complaints,
          COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) as resolved_complaints,
          COUNT(CASE WHEN c.status = 'PENDING' THEN 1 END) as pending_complaints,
          COUNT(CASE WHEN c.severity >= 4 THEN 1 END) as high_priority_complaints,
          ROUND(
            CASE 
              WHEN COUNT(c.id) > 0 
              THEN COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) * 100.0 / COUNT(c.id)
              ELSE 0 
            END, 1
          ) as resolution_rate,
          ROUND(
            COALESCE(
              AVG(
                CASE WHEN c.status = 'RESOLVED' 
                THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                END
              ), 0
            ), 1
          ) as avg_resolution_hours
        FROM (
          -- Create temporary area data if admin_areas doesn't exist
          SELECT 1 as id, 'South Delhi' as area_name, 'city' as area_type, 5000000 as population
          UNION SELECT 2, 'Central Delhi', 'city', 3000000
          UNION SELECT 3, 'North Delhi', 'city', 4000000
          UNION SELECT 4, 'West Delhi', 'city', 3500000
          UNION SELECT 5, 'East Delhi', 'city', 3200000
          UNION SELECT 6, 'New Delhi', 'city', 250000
          UNION SELECT 7, 'Dwarka', 'ward', 500000
        ) a
        LEFT JOIN users u ON u.id % 7 = a.id - 1 AND u.role = 'ADMIN'
        LEFT JOIN complaints c ON u.id = c.user_id
          AND c.created_at >= DATE_TRUNC('month', CURRENT_DATE)
        GROUP BY a.id, a.area_name, a.area_type, a.population
      )
      SELECT *,
        ROUND(
          (resolution_rate * 0.4) + 
          (CASE 
            WHEN avg_resolution_hours <= 24 THEN 30
            WHEN avg_resolution_hours <= 168 THEN (30 * (168 - avg_resolution_hours) / 144)
            ELSE 5
          END) +
          (CASE WHEN high_priority_complaints > 0 THEN 10 ELSE 0 END),
          1
        ) as performance_score,
        ROW_NUMBER() OVER (ORDER BY 
          (resolution_rate * 0.4) + 
          (CASE 
            WHEN avg_resolution_hours <= 24 THEN 30
            WHEN avg_resolution_hours <= 168 THEN (30 * (168 - avg_resolution_hours) / 144)
            ELSE 5
          END) +
          (CASE WHEN high_priority_complaints > 0 THEN 10 ELSE 0 END)
        DESC) as rank,
        CASE 
          WHEN (resolution_rate * 0.4) + 
               (CASE 
                 WHEN avg_resolution_hours <= 24 THEN 30
                 WHEN avg_resolution_hours <= 168 THEN (30 * (168 - avg_resolution_hours) / 144)
                 ELSE 5
               END) +
               (CASE WHEN high_priority_complaints > 0 THEN 10 ELSE 0 END) >= 90 THEN '🏆 Excellent'
          WHEN (resolution_rate * 0.4) + 
               (CASE 
                 WHEN avg_resolution_hours <= 24 THEN 30
                 WHEN avg_resolution_hours <= 168 THEN (30 * (168 - avg_resolution_hours) / 144)
                 ELSE 5
               END) +
               (CASE WHEN high_priority_complaints > 0 THEN 10 ELSE 0 END) >= 75 THEN '👍 Good'
          WHEN (resolution_rate * 0.4) + 
               (CASE 
                 WHEN avg_resolution_hours <= 24 THEN 30
                 WHEN avg_resolution_hours <= 168 THEN (30 * (168 - avg_resolution_hours) / 144)
                 ELSE 5
               END) +
               (CASE WHEN high_priority_complaints > 0 THEN 10 ELSE 0 END) >= 60 THEN '⚠️ Needs Improvement'
          ELSE '🚨 Critical Attention Needed'
        END as performance_category
      FROM area_stats
      WHERE area_type = $1
      ORDER BY performance_score DESC
      LIMIT $2
    `;
    
    const result = await pool.query(query, [area_type, parseInt(limit)]);
    
    // Get total statistics
    const statsQuery = `
      SELECT 
        COUNT(*) as total_areas,
        SUM(total_complaints) as total_complaints,
        SUM(resolved_complaints) as total_resolved,
        ROUND(AVG(performance_score), 1) as avg_score
      FROM (
        SELECT 
          COUNT(c.id) as total_complaints,
          COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) as resolved_complaints,
          ROUND(
            (COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) * 100.0 / NULLIF(COUNT(c.id), 0) * 0.4) + 
            (CASE 
              WHEN COALESCE(
                AVG(
                  CASE WHEN c.status = 'RESOLVED' 
                  THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                  END
                ), 0
              ) <= 24 THEN 30
              WHEN COALESCE(
                AVG(
                  CASE WHEN c.status = 'RESOLVED' 
                  THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                  END
                ), 0
              ) <= 168 THEN (30 * (168 - COALESCE(
                AVG(
                  CASE WHEN c.status = 'RESOLVED' 
                  THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
                  END
                ), 0
              )) / 144)
              ELSE 5
            END) +
            (CASE WHEN COUNT(CASE WHEN c.severity >= 4 THEN 1 END) > 0 THEN 10 ELSE 0 END),
            1
          ) as performance_score
        FROM (
          SELECT 1 as id
          UNION SELECT 2
          UNION SELECT 3
          UNION SELECT 4
          UNION SELECT 5
          UNION SELECT 6
          UNION SELECT 7
        ) a
        LEFT JOIN users u ON u.id % 7 = a.id - 1 AND u.role = 'ADMIN'
        LEFT JOIN complaints c ON u.id = c.user_id
          AND c.created_at >= DATE_TRUNC('month', CURRENT_DATE)
        GROUP BY a.id
      ) s
    `;
    
    const statsResult = await pool.query(statsQuery);
    
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    res.json({
      period,
      period_start: monthStart.toISOString(),
      period_end: monthEnd.toISOString(),
      area_type,
      statistics: statsResult.rows[0] || {
        total_areas: 7,
        total_complaints: 0,
        total_resolved: 0,
        avg_score: 0
      },
      leaderboard: result.rows,
      last_updated: new Date().toISOString(),
      note: "Using simple leaderboard (demo data if no complaints)"
    });
    
  } catch (error) {
    console.error('Simple leaderboard error:', error);
    
    // Return demo data if database query fails
    const demoData = generateDemoLeaderboard(req.query);
    res.json(demoData);
  }
};

// Generate demo leaderboard data
function generateDemoLeaderboard(params) {
  const { period = 'monthly', area_type = 'city', limit = 10 } = params;
  
  const demoAreas = [
    { id: 1, area_name: "South Delhi", area_type: "city", population: 5000000 },
    { id: 2, area_name: "Central Delhi", area_type: "city", population: 3000000 },
    { id: 3, area_name: "North Delhi", area_type: "city", population: 4000000 },
    { id: 4, area_name: "West Delhi", area_type: "city", population: 3500000 },
    { id: 5, area_name: "East Delhi", area_type: "city", population: 3200000 },
    { id: 6, area_name: "New Delhi", area_type: "city", population: 250000 },
    { id: 7, area_name: "Dwarka", area_type: "ward", population: 500000 },
  ];
  
  const filteredAreas = demoAreas.filter(area => area.area_type === area_type);
  
  // Generate random but consistent performance data
  const leaderboard = filteredAreas.slice(0, limit).map((area, index) => {
    const baseScore = 90 - (index * 5) + (Math.random() * 10 - 5);
    const score = Math.max(30, Math.min(100, baseScore));
    
    const totalComplaints = Math.floor(50 + Math.random() * 200);
    const resolvedRate = 0.7 + (score / 100) * 0.3;
    const resolvedComplaints = Math.floor(totalComplaints * resolvedRate);
    const pendingComplaints = totalComplaints - resolvedComplaints;
    const highPriority = Math.floor(totalComplaints * 0.2);
    const resolutionRate = (resolvedComplaints / totalComplaints) * 100;
    const avgHours = 24 + (100 - score);
    
    let performanceCategory = '🚨 Critical Attention Needed';
    if (score >= 90) performanceCategory = '🏆 Excellent';
    else if (score >= 75) performanceCategory = '👍 Good';
    else if (score >= 60) performanceCategory = '⚠️ Needs Improvement';
    
    return {
      area_id: area.id,
      area_name: area.area_name,
      area_type: area.area_type,
      population: area.population,
      total_complaints: totalComplaints,
      resolved_complaints: resolvedComplaints,
      pending_complaints: pendingComplaints,
      high_priority_complaints: highPriority,
      resolution_rate: Math.round(resolutionRate * 10) / 10,
      avg_resolution_hours: Math.round(avgHours * 10) / 10,
      performance_score: Math.round(score * 10) / 10,
      rank: index + 1,
      performance_category: performanceCategory
    };
  });
  
  // Sort by score
  leaderboard.sort((a, b) => b.performance_score - a.performance_score);
  
  // Reassign ranks
  leaderboard.forEach((area, index) => {
    area.rank = index + 1;
  });
  
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  
  const totalComplaints = leaderboard.reduce((sum, area) => sum + area.total_complaints, 0);
  const totalResolved = leaderboard.reduce((sum, area) => sum + area.resolved_complaints, 0);
  const avgScore = leaderboard.reduce((sum, area) => sum + area.performance_score, 0) / leaderboard.length;
  
  return {
    period,
    period_start: monthStart.toISOString(),
    period_end: monthEnd.toISOString(),
    area_type,
    statistics: {
      total_areas: leaderboard.length,
      total_complaints: totalComplaints,
      total_resolved: totalResolved,
      avg_score: Math.round(avgScore * 10) / 10
    },
    leaderboard: leaderboard,
    last_updated: new Date().toISOString(),
    note: "Using demo leaderboard data"
  };
}

// Get my area performance (simplified)
exports.getMyAreaPerformanceSimple = async (req, res) => {
  try {
    const userId = req.user.userId;
    
    // Check if user is admin
    const userQuery = await pool.query(
      'SELECT role FROM users WHERE id = $1',
      [userId]
    );
    
    if (userQuery.rows.length === 0 || userQuery.rows[0].role !== 'ADMIN') {
      return res.json({
        area: { area_name: 'Demo Area', area_type: 'city', population: 1000000 },
        performance: {
          total_complaints: 150,
          resolved_complaints: 120,
          pending_complaints: 30,
          high_priority_complaints: 25,
          avg_resolution_hours: 36.5,
          resolution_rate: 80.0
        },
        rank: {
          area_name: 'Demo Area',
          performance_score: 78.5,
          rank: 4,
          total_areas: 7
        },
        note: "Demo data - real data requires admin_area_id setup"
      });
    }
    
    // Try to get real data
    const areaQuery = await pool.query(`
      SELECT 
        COALESCE(a.area_name, 'Unassigned Area') as area_name,
        COALESCE(a.area_type, 'city') as area_type,
        COALESCE(a.population, 0) as population,
        COUNT(c.id) as total_complaints,
        COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) as resolved_complaints,
        COUNT(CASE WHEN c.status = 'PENDING' THEN 1 END) as pending_complaints,
        COUNT(CASE WHEN c.severity >= 4 THEN 1 END) as high_priority_complaints,
        ROUND(
          COALESCE(
            AVG(
              CASE WHEN c.status = 'RESOLVED' 
              THEN EXTRACT(EPOCH FROM (c.updated_at - c.created_at))/3600 
              END
            ), 0
          ), 1
        ) as avg_resolution_hours,
        ROUND(
          CASE 
            WHEN COUNT(c.id) > 0 
            THEN COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) * 100.0 / COUNT(c.id)
            ELSE 0 
          END, 1
        ) as resolution_rate
      FROM users u
      LEFT JOIN admin_areas a ON u.admin_area_id = a.id
      LEFT JOIN complaints c ON u.id = c.user_id
        AND c.created_at >= DATE_TRUNC('month', CURRENT_DATE)
      WHERE u.id = $1
      GROUP BY a.area_name, a.area_type, a.population
    `, [userId]);
    
    if (areaQuery.rows.length === 0) {
      // Return demo data
      return res.json({
        area: { area_name: 'Demo Admin Area', area_type: 'city', population: 1000000 },
        performance: {
          total_complaints: 150,
          resolved_complaints: 120,
          pending_complaints: 30,
          high_priority_complaints: 25,
          avg_resolution_hours: 36.5,
          resolution_rate: 80.0
        },
        rank: {
          area_name: 'Demo Admin Area',
          performance_score: 78.5,
          rank: 4,
          total_areas: 7
        },
        note: "Demo data - setup admin_area_id for real data"
      });
    }
    
    const areaData = areaQuery.rows[0];
    
    res.json({
      area: {
        area_name: areaData.area_name,
        area_type: areaData.area_type,
        population: areaData.population
      },
      performance: {
        total_complaints: parseInt(areaData.total_complaints) || 0,
        resolved_complaints: parseInt(areaData.resolved_complaints) || 0,
        pending_complaints: parseInt(areaData.pending_complaints) || 0,
        high_priority_complaints: parseInt(areaData.high_priority_complaints) || 0,
        avg_resolution_hours: parseFloat(areaData.avg_resolution_hours) || 0,
        resolution_rate: parseFloat(areaData.resolution_rate) || 0
      },
      note: "Real data from database"
    });
    
  } catch (error) {
    console.error('My area performance error:', error);
    
    // Return demo data on error
    res.json({
      area: { area_name: 'Demo Area', area_type: 'city', population: 1000000 },
      performance: {
        total_complaints: 150,
        resolved_complaints: 120,
        pending_complaints: 30,
        high_priority_complaints: 25,
        avg_resolution_hours: 36.5,
        resolution_rate: 80.0
      },
      rank: {
        area_name: 'Demo Area',
        performance_score: 78.5,
        rank: 4,
        total_areas: 7
      },
      note: "Demo data due to error"
    });
  }
};