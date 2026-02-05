#!/usr/bin/env node

const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function refreshHeatmap() {
  console.log(`[${new Date().toISOString()}] Refreshing heatmap data...`);
  
  try {
    // Refresh materialized view if it exists
    await pool.query(`
      DO $$ 
      BEGIN 
        IF EXISTS (
          SELECT 1 FROM pg_matviews WHERE matviewname = 'heatmap_complaints_summary'
        ) THEN
          REFRESH MATERIALIZED VIEW CONCURRENTLY heatmap_complaints_summary;
          RAISE NOTICE 'Heatmap materialized view refreshed';
        ELSE
          RAISE NOTICE 'Heatmap materialized view does not exist, creating simple view';
          
          CREATE OR REPLACE VIEW heatmap_simple AS
          SELECT 
            FLOOR(ST_Y(location::geometry) * 100) as grid_y,
            FLOOR(ST_X(location::geometry) * 100) as grid_x,
            COUNT(*) as count,
            AVG(severity) as avg_severity
          FROM complaints
          WHERE status != 'RESOLVED'
            AND created_at > NOW() - INTERVAL '7 days'
          GROUP BY 
            FLOOR(ST_Y(location::geometry) * 100),
            FLOOR(ST_X(location::geometry) * 100);
        END IF;
      END $$;
    `);
    
    // Clean up old cache entries
    await pool.query(`
      DELETE FROM heatmap_cache 
      WHERE expires_at < NOW() - INTERVAL '1 hour'
    `);
    
    console.log('✅ Heatmap refresh completed');
    
  } catch (error) {
    console.error('❌ Refresh failed:', error.message);
  } finally {
    await pool.end();
  }
}

// Run if called directly
if (require.main === module) {
  refreshHeatmap();
}

module.exports = refreshHeatmap;