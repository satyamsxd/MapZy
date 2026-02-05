const { Pool } = require('pg');
require('dotenv').config();

async function optimizeDatabase() {
    const pool = new Pool({
        connectionString: process.env.DATABASE_URL
    });
    
    try {
        console.log('Starting database optimization...');
        
        // Create indexes
        await pool.query(`
            CREATE INDEX IF NOT EXISTS idx_complaints_location_gist 
            ON complaints USING GIST(location);
            
            CREATE INDEX IF NOT EXISTS idx_complaints_created_at_desc 
            ON complaints(created_at DESC);
            
            CREATE INDEX IF NOT EXISTS idx_complaints_status_severity 
            ON complaints(status, severity);
            
            CREATE INDEX IF NOT EXISTS idx_complaints_user_created 
            ON complaints(user_id, created_at DESC);
            
            CREATE INDEX IF NOT EXISTS idx_complaints_lat_lng 
            ON complaints(
                (ST_Y(location::geometry)),
                (ST_X(location::geometry))
            );
        `);
        
        console.log('Database indexes created successfully');
        
        // Analyze tables
        await pool.query('ANALYZE complaints;');
        await pool.query('ANALYZE users;');
        
        console.log('Tables analyzed for query optimization');
        
        // Create materialized view
        await pool.query(`
            CREATE MATERIALIZED VIEW IF NOT EXISTS heatmap_complaints_summary AS
            SELECT 
                FLOOR(ST_Y(location::geometry) * 100) * 1000 + FLOOR(ST_X(location::geometry) * 100) as grid_id,
                (FLOOR(ST_Y(location::geometry) * 100) / 100 + 0.005) as grid_lat,
                (FLOOR(ST_X(location::geometry) * 100) / 100 + 0.005) as grid_lng,
                COUNT(*) as complaint_count,
                AVG(severity) as avg_severity,
                MAX(severity) as max_severity,
                COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending_count,
                COUNT(CASE WHEN severity >= 4 THEN 1 END) as high_priority_count,
                COUNT(CASE WHEN created_at > NOW() - INTERVAL '24 hours' THEN 1 END) as last_24h_count,
                MAX(created_at) as latest_complaint
            FROM complaints
            WHERE status != 'RESOLVED'
            GROUP BY 
                FLOOR(ST_Y(location::geometry) * 100),
                FLOOR(ST_X(location::geometry) * 100)
            WITH DATA;
            
            CREATE UNIQUE INDEX IF NOT EXISTS idx_heatmap_grid 
            ON heatmap_complaints_summary(grid_id);
            
            CREATE INDEX IF NOT EXISTS idx_heatmap_location 
            ON heatmap_complaints_summary(grid_lat, grid_lng);
        `);
        
        console.log('Materialized view created successfully');
        
    } catch (error) {
        console.error('Database optimization failed:', error);
    } finally {
        await pool.end();
    }
}

optimizeDatabase();