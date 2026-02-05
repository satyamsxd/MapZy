const pool = require("../db");
const { emitNewComplaint } = require("../../socket");
const Redis = require("ioredis");

// Initialize Redis for caching
const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379");

// Cache TTL (5 minutes for heatmap data)
const CACHE_TTL = 300;

exports.getHeatmapData = async (req, res) => {
    try {
        const { 
            bounds, // [sw_lng, sw_lat, ne_lng, ne_lat]
            zoom,   // Zoom level
            filters = {},
            aggregation = 'grid' // 'grid', 'point', 'cluster'
        } = req.query;
        
        const userId = req.user.userId;
        const userRole = req.user.role;
        
        // Create cache key
        const cacheKey = `heatmap:${JSON.stringify({ bounds, zoom, filters, aggregation, userRole })}`;
        
        // Try cache first
        const cached = await redis.get(cacheKey);
        if (cached) {
            return res.json(JSON.parse(cached));
        }
        
        let data;
        
        // Different aggregation strategies based on zoom level
        if (aggregation === 'grid' && zoom <= 12) {
            // Use grid aggregation for lower zoom levels (city/regional view)
            data = await getGridHeatmapData(bounds, zoom, filters, userRole, userId);
        } else if (aggregation === 'cluster' && zoom <= 14) {
            // Use clustering for medium zoom
            data = await getClusteredHeatmapData(bounds, zoom, filters, userRole, userId);
        } else {
            // Use individual points for high zoom (street level)
            data = await getPointHeatmapData(bounds, zoom, filters, userRole, userId);
        }
        
        // Cache the result
        await redis.setex(cacheKey, CACHE_TTL, JSON.stringify(data));
        
        res.json(data);
        
    } catch (error) {
        console.error("Heatmap data error:", error);
        res.status(500).json({ error: "Failed to fetch heatmap data" });
    }
};

// Grid-based aggregation (most efficient for large datasets)
async function getGridHeatmapData(bounds, zoom, filters, userRole, userId) {
    const [swLng, swLat, neLng, neLat] = bounds.map(parseFloat);
    
    // Calculate grid size based on zoom level
    const gridSize = calculateGridSize(zoom);
    
    const query = `
        WITH filtered_complaints AS (
            SELECT 
                c.*,
                ST_Y(c.location::geometry) as lat,
                ST_X(c.location::geometry) as lng
            FROM complaints c
            ${userRole === 'CITIZEN' ? 'WHERE c.user_id = $1' : ''}
            ${filters.status ? 'AND c.status = $2' : ''}
            ${filters.severity ? 'AND c.severity = $3' : ''}
        ),
        grid_data AS (
            SELECT 
                -- Create grid cell
                FLOOR(lat / $4) * $4 + $4/2 as grid_lat,
                FLOOR(lng / $5) * $5 + $5/2 as grid_lng,
                COUNT(*) as count,
                AVG(severity) as avg_severity,
                MAX(severity) as max_severity,
                COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending,
                COUNT(CASE WHEN created_at > NOW() - INTERVAL '24 hours' THEN 1 END) as recent_24h,
                JSON_AGG(
                    JSON_BUILD_OBJECT(
                        'id', id,
                        'lat', lat,
                        'lng', lng,
                        'severity', severity,
                        'status', status,
                        'description', description
                    ) ORDER BY created_at DESC LIMIT 5
                ) as sample_complaints
            FROM filtered_complaints
            WHERE lat BETWEEN $6 AND $7
              AND lng BETWEEN $8 AND $9
            GROUP BY 
                FLOOR(lat / $4),
                FLOOR(lng / $5)
        )
        SELECT * FROM grid_data
        ORDER BY count DESC
        LIMIT 1000
    `;
    
    const params = [];
    let paramCount = 1;
    
    if (userRole === 'CITIZEN') params.push(userId);
    if (filters.status) params.push(filters.status);
    if (filters.severity) params.push(parseInt(filters.severity));
    
    params.push(gridSize.lat, gridSize.lng, swLat, neLat, swLng, neLng);
    
    const result = await pool.query(query, params);
    
    return {
        type: 'grid',
        zoom: zoom,
        gridSize: gridSize,
        data: result.rows,
        totalPoints: result.rows.reduce((sum, row) => sum + row.count, 0),
        timestamp: new Date().toISOString()
    };
}

// Point-based data (for high zoom levels)
async function getPointHeatmapData(bounds, zoom, filters, userRole, userId) {
    const [swLng, swLat, neLng, neLat] = bounds.map(parseFloat);
    
    const query = `
        SELECT 
            c.id,
            ST_Y(c.location::geometry) as lat,
            ST_X(c.location::geometry) as lng,
            c.severity,
            c.status,
            c.description,
            c.created_at,
            c.image_url,
            u.full_name as user_name
        FROM complaints c
        LEFT JOIN users u ON c.user_id = u.id
        WHERE ST_Y(c.location::geometry) BETWEEN $1 AND $2
          AND ST_X(c.location::geometry) BETWEEN $3 AND $4
          ${userRole === 'CITIZEN' ? 'AND c.user_id = $5' : ''}
          ${filters.status ? 'AND c.status = $6' : ''}
          ${filters.severity ? 'AND c.severity = $7' : ''}
        ORDER BY c.created_at DESC
        LIMIT $8
    `;
    
    const limit = calculateLimit(zoom);
    const params = [swLat, neLat, swLng, neLng];
    let paramCount = 5;
    
    if (userRole === 'CITIZEN') params.push(userId);
    if (filters.status) params.push(filters.status);
    if (filters.severity) params.push(parseInt(filters.severity));
    params.push(limit);
    
    const result = await pool.query(query, params);
    
    return {
        type: 'points',
        zoom: zoom,
        data: result.rows,
        total: result.rows.length,
        timestamp: new Date().toISOString()
    };
}

// AI-powered clustering
async function getClusteredHeatmapData(bounds, zoom, filters, userRole, userId) {
    // First get points within bounds
    const [swLng, swLat, neLng, neLat] = bounds.map(parseFloat);
    
    const query = `
        SELECT 
            c.id,
            ST_Y(c.location::geometry) as lat,
            ST_X(c.location::geometry) as lng,
            c.severity
        FROM complaints c
        WHERE ST_Y(c.location::geometry) BETWEEN $1 AND $2
          AND ST_X(c.location::geometry) BETWEEN $3 AND $4
          ${userRole === 'CITIZEN' ? 'AND c.user_id = $5' : ''}
          ${filters.status ? 'AND c.status = $6' : ''}
        LIMIT 5000
    `;
    
    const params = [swLat, neLat, swLng, neLng];
    if (userRole === 'CITIZEN') params.push(userId);
    if (filters.status) params.push(filters.status);
    
    const result = await pool.query(query, params);
    
    if (result.rows.length === 0) {
        return { type: 'clusters', clusters: [], hotspots: [] };
    }
    
    // Call AI service for clustering
    try {
        const aiResponse = await axios.post(
            `${process.env.PYTHON_SERVICE_URL}/api/ai/cluster`,
            {
                complaints: result.rows.map(row => ({
                    id: row.id,
                    lat: row.lat,
                    lng: row.lng,
                    severity: row.severity
                })),
                eps_km: calculateClusterRadius(zoom),
                min_samples: 3
            }
        );
        
        return {
            type: 'clusters',
            zoom: zoom,
            ...aiResponse.data,
            timestamp: new Date().toISOString()
        };
        
    } catch (aiError) {
        console.error("AI clustering failed, using DBSCAN fallback:", aiError);
        return fallbackClustering(result.rows, zoom);
    }
}

// Helper functions
function calculateGridSize(zoom) {
    // Adjust grid size based on zoom level
    if (zoom <= 8) return { lat: 1.0, lng: 1.0 };     // Country level
    if (zoom <= 10) return { lat: 0.5, lng: 0.5 };    // State level
    if (zoom <= 12) return { lat: 0.1, lng: 0.1 };    // City level
    if (zoom <= 14) return { lat: 0.05, lng: 0.05 };  // District level
    return { lat: 0.01, lng: 0.01 };                  // Street level
}

function calculateLimit(zoom) {
    // Adjust limit based on zoom level
    if (zoom <= 10) return 1000;
    if (zoom <= 12) return 5000;
    if (zoom <= 14) return 10000;
    return 20000;
}

function calculateClusterRadius(zoom) {
    if (zoom <= 10) return 5.0;   // Large clusters for overview
    if (zoom <= 12) return 2.0;   // Medium clusters
    if (zoom <= 14) return 1.0;   // Small clusters
    return 0.5;                   // Very small clusters
}

// Simple fallback clustering (when AI service is down)
function fallbackClustering(points, zoom) {
    const clusters = [];
    const gridSize = calculateGridSize(zoom);
    
    const gridMap = new Map();
    
    points.forEach(point => {
        const gridKey = `${Math.floor(point.lat / gridSize.lat)}_${Math.floor(point.lng / gridSize.lng)}`;
        
        if (!gridMap.has(gridKey)) {
            gridMap.set(gridKey, {
                points: [],
                totalSeverity: 0
            });
        }
        
        const grid = gridMap.get(gridKey);
        grid.points.push(point);
        grid.totalSeverity += point.severity;
    });
    
    let clusterId = 0;
    for (const [key, grid] of gridMap.entries()) {
        if (grid.points.length >= 3) {
            const centerLat = grid.points.reduce((sum, p) => sum + p.lat, 0) / grid.points.length;
            const centerLng = grid.points.reduce((sum, p) => sum + p.lng, 0) / grid.points.length;
            const avgSeverity = grid.totalSeverity / grid.points.length;
            
            clusters.push({
                cluster_id: clusterId++,
                center: { lat: centerLat, lng: centerLng },
                radius_km: gridSize.lat * 111 / 2, // Approximate radius
                total_complaints: grid.points.length,
                avg_severity: avgSeverity,
                complaint_ids: grid.points.map(p => p.id),
                is_hotspot: grid.points.length >= 5 || avgSeverity >= 4,
                priority_level: Math.min(grid.points.length * 10 + avgSeverity * 10, 100)
            });
        }
    }
    
    const hotspots = clusters.filter(c => c.is_hotspot);
    
    return {
        clusters: clusters,
        hotspots: hotspots,
        statistics: {
            total_complaints: points.length,
            cluster_count: clusters.length,
            hotspot_count: hotspots.length
        }
    };
}

// Get heatmap statistics
exports.getHeatmapStats = async (req, res) => {
    try {
        const cacheKey = 'heatmap:stats';
        const cached = await redis.get(cacheKey);
        
        if (cached) {
            return res.json(JSON.parse(cached));
        }
        
        const query = `
            SELECT 
                COUNT(*) as total_complaints,
                COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending,
                COUNT(CASE WHEN status = 'RESOLVED' THEN 1 END) as resolved,
                COUNT(CASE WHEN severity >= 4 THEN 1 END) as high_priority,
                COUNT(CASE WHEN created_at > NOW() - INTERVAL '24 hours' THEN 1 END) as last_24h,
                COUNT(CASE WHEN created_at > NOW() - INTERVAL '7 days' THEN 1 END) as last_7d,
                AVG(severity) as avg_severity,
                PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY severity) as median_severity,
                MIN(created_at) as oldest_complaint,
                MAX(created_at) as newest_complaint
            FROM complaints
        `;
        
        const result = await pool.query(query);
        
        // Get spatial distribution
        const spatialQuery = `
            WITH bounds AS (
                SELECT 
                    MIN(ST_Y(location::geometry)) as min_lat,
                    MAX(ST_Y(location::geometry)) as max_lat,
                    MIN(ST_X(location::geometry)) as min_lng,
                    MAX(ST_X(location::geometry)) as max_lng
                FROM complaints
            ),
            density AS (
                SELECT 
                    COUNT(*) / 
                    GREATEST(
                        (MAX(ST_Y(location::geometry)) - MIN(ST_Y(location::geometry))) *
                        (MAX(ST_X(location::geometry)) - MIN(ST_X(location::geometry))) * 12364,
                        1
                    ) as complaints_per_sqkm
                FROM complaints
            )
            SELECT * FROM bounds, density
        `;
        
        const spatialResult = await pool.query(spatialQuery);
        
        const stats = {
            ...result.rows[0],
            spatial: spatialResult.rows[0],
            timestamp: new Date().toISOString()
        };
        
        await redis.setex(cacheKey, 60, JSON.stringify(stats)); // 1 minute cache for stats
        
        res.json(stats);
        
    } catch (error) {
        console.error("Heatmap stats error:", error);
        res.status(500).json({ error: "Failed to fetch heatmap statistics" });
    }
};

// Real-time updates via Server-Sent Events
exports.getHeatmapUpdates = async (req, res) => {
    try {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        
        const userId = req.user.userId;
        const userRole = req.user.role;
        
        // Send initial data
        const initialData = await getHeatmapDataForUser(userId, userRole);
        res.write(`data: ${JSON.stringify({ type: 'INITIAL', data: initialData })}\n\n`);
        
        // Listen for new complaints via socket
        const sendUpdate = (event) => {
            if (event.type === 'NEW_COMPLAINT') {
                const update = {
                    type: 'NEW_POINT',
                    point: {
                        lat: event.payload.lat,
                        lng: event.payload.lng,
                        severity: event.payload.severity,
                        id: event.payload.id
                    }
                };
                res.write(`data: ${JSON.stringify(update)}\n\n`);
            }
        };
        
        // Store connection for later cleanup
        req.app.locals.heatmapConnections = req.app.locals.heatmapConnections || new Map();
        req.app.locals.heatmapConnections.set(userId, { res, sendUpdate });
        
        // Clean up on client disconnect
        req.on('close', () => {
            req.app.locals.heatmapConnections.delete(userId);
        });
        
    } catch (error) {
        console.error("SSE error:", error);
        res.status(500).end();
    }
};

// Helper to get heatmap data for user
async function getHeatmapDataForUser(userId, userRole) {
    // Simplified version for SSE
    const query = userRole === 'CITIZEN' 
        ? `SELECT id, ST_Y(location::geometry) as lat, ST_X(location::geometry) as lng, severity 
           FROM complaints WHERE user_id = $1 AND status != 'RESOLVED' 
           ORDER BY created_at DESC LIMIT 1000`
        : `SELECT id, ST_Y(location::geometry) as lat, ST_X(location::geometry) as lng, severity 
           FROM complaints WHERE status != 'RESOLVED' 
           ORDER BY created_at DESC LIMIT 5000`;
    
    const params = userRole === 'CITIZEN' ? [userId] : [];
    const result = await pool.query(query, params);
    
    return result.rows;
}