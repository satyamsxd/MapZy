const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'mapzy',
  password: process.env.DB_PASSWORD || 'kanika4db',
  port: process.env.DB_PORT || 5432,
  max: 20, // Connection pool size
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

async function runQuery(query, params = []) {
  const client = await pool.connect();
  try {
    console.log(`Executing: ${query.substring(0, 100)}...`);
    const start = Date.now();
    const result = await client.query(query, params);
    const duration = Date.now() - start;
    console.log(`✓ Completed in ${duration}ms (${result.rowCount || 0} rows affected)`);
    return result;
  } catch (error) {
    console.error(`✗ Query failed: ${error.message}`);
    throw error;
  } finally {
    client.release();
  }
}

async function checkExistingIndexes() {
  console.log('\n🔍 Checking existing indexes...');
  
  const query = `
    SELECT 
      schemaname,
      tablename,
      indexname,
      indexdef
    FROM pg_indexes 
    WHERE schemaname = 'public'
      AND tablename IN ('complaints', 'users')
    ORDER BY tablename, indexname;
  `;
  
  const result = await runQuery(query);
  console.log(`Found ${result.rows.length} existing indexes`);
  
  result.rows.forEach(row => {
    console.log(`  - ${row.indexname} on ${row.tablename}`);
  });
  
  return result.rows;
}

async function createSpatialIndexes() {
  console.log('\n🗺️ Creating spatial indexes...');
  
  const indexes = [
    // GiST index for spatial queries (most important)
    `CREATE INDEX IF NOT EXISTS idx_complaints_location_gist 
     ON complaints USING GIST(location)`,
    
    // B-tree indexes for common filters
    `CREATE INDEX IF NOT EXISTS idx_complaints_created_at_desc 
     ON complaints(created_at DESC)`,
    
    `CREATE INDEX IF NOT EXISTS idx_complaints_status 
     ON complaints(status) WHERE status != 'RESOLVED'`,
    
    `CREATE INDEX IF NOT EXISTS idx_complaints_severity 
     ON complaints(severity) WHERE severity >= 3`,
    
    // Composite indexes for common query patterns
    `CREATE INDEX IF NOT EXISTS idx_complaints_status_severity 
     ON complaints(status, severity)`,
    
    `CREATE INDEX IF NOT EXISTS idx_complaints_user_created 
     ON complaints(user_id, created_at DESC)`,
    
    // Expression indexes for lat/lng extraction
    `CREATE INDEX IF NOT EXISTS idx_complaints_lat 
     ON complaints((ST_Y(location::geometry)))`,
    
    `CREATE INDEX IF NOT EXISTS idx_complaints_lng 
     ON complaints((ST_X(location::geometry)))`,
    
    // For bounding box queries
    `CREATE INDEX IF NOT EXISTS idx_complaints_lat_lng_bbox 
     ON complaints(
       (ST_Y(location::geometry)),
       (ST_X(location::geometry))
     )`,
    
    // For proximity searches
    `CREATE INDEX IF NOT EXISTS idx_complaints_geography 
     ON complaints USING GIST(geography(location))`,
  ];
  
  for (const indexQuery of indexes) {
    try {
      await runQuery(indexQuery);
    } catch (error) {
      console.warn(`  Skipping index (might already exist): ${error.message}`);
    }
  }
  
  console.log('✓ Spatial indexes created');
}

async function createHeatmapMaterializedView() {
  console.log('\n📊 Creating heatmap materialized view...');
  
  const viewQuery = `
    DROP MATERIALIZED VIEW IF EXISTS heatmap_complaints_summary;
    
    CREATE MATERIALIZED VIEW heatmap_complaints_summary AS
    WITH grid_cells AS (
      SELECT 
        -- Create 0.01 degree grid cells (~1.1km at equator)
        FLOOR(ST_Y(location::geometry) * 100) as grid_y,
        FLOOR(ST_X(location::geometry) * 100) as grid_x,
        COUNT(*) as complaint_count,
        AVG(severity) as avg_severity,
        MAX(severity) as max_severity,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending_count,
        COUNT(CASE WHEN severity >= 4 THEN 1 END) as high_priority_count,
        COUNT(CASE WHEN created_at > NOW() - INTERVAL '24 hours' THEN 1 END) as last_24h_count,
        MAX(created_at) as latest_complaint,
      (ARRAY_AGG(
  json_build_object(
    'id', id,
    'severity', severity,
    'status', status,
    'created_at', created_at
  ) ORDER BY created_at DESC
))[1:5] as sample_complaints
      FROM complaints
      WHERE status != 'RESOLVED'
        AND created_at > NOW() - INTERVAL '90 days' -- Only recent complaints for heatmap
      GROUP BY 
        FLOOR(ST_Y(location::geometry) * 100),
        FLOOR(ST_X(location::geometry) * 100)
      HAVING COUNT(*) >= 1 -- Only cells with complaints
    )
    SELECT 
      grid_y * 1000 + grid_x as grid_id,
      (grid_y / 100.0) + 0.005 as grid_lat,  -- Center of grid cell
      (grid_x / 100.0) + 0.005 as grid_lng,
      complaint_count,
      ROUND(avg_severity::numeric, 2) as avg_severity,
      max_severity,
      pending_count,
      high_priority_count,
      last_24h_count,
      latest_complaint,
      sample_complaints
    FROM grid_cells;
  `;
  
  await runQuery(viewQuery);
  
  // Create indexes on the materialized view
  const viewIndexes = [
    `CREATE UNIQUE INDEX idx_heatmap_grid_id ON heatmap_complaints_summary(grid_id)`,
    `CREATE INDEX idx_heatmap_grid_location ON heatmap_complaints_summary(grid_lat, grid_lng)`,
    `CREATE INDEX idx_heatmap_complaint_count ON heatmap_complaints_summary(complaint_count DESC)`,
    `CREATE INDEX idx_heatmap_avg_severity ON heatmap_complaints_summary(avg_severity DESC)`,
    `CREATE INDEX idx_heatmap_latest_complaint ON heatmap_complaints_summary(latest_complaint DESC)`,
  ];
  
  for (const indexQuery of viewIndexes) {
    try {
      await runQuery(indexQuery);
    } catch (error) {
      console.warn(`  Skipping view index: ${error.message}`);
    }
  }
  
  console.log('✓ Heatmap materialized view created');
}

async function createPerformanceFunctions() {
  console.log('\n⚡ Creating performance functions...');
  
  const functions = `
    -- Function to refresh heatmap view
    CREATE OR REPLACE FUNCTION refresh_heatmap_summary()
    RETURNS void AS $$
    BEGIN
      REFRESH MATERIALIZED VIEW CONCURRENTLY heatmap_complaints_summary;
    END;
    $$ LANGUAGE plpgsql;
    
    -- Function to get heatmap data for bounding box
    CREATE OR REPLACE FUNCTION get_heatmap_for_bounds(
      min_lat FLOAT,
      max_lat FLOAT,
      min_lng FLOAT,
      max_lng FLOAT,
      zoom_level INT DEFAULT 12
    )
    RETURNS TABLE (
      grid_lat FLOAT,
      grid_lng FLOAT,
      complaint_count INT,
      avg_severity FLOAT,
      max_severity INT,
      pending_count INT,
      high_priority_count INT,
      last_24h_count INT,
      grid_size FLOAT
    ) AS $$
    DECLARE
      grid_size FLOAT;
    BEGIN
      -- Calculate grid size based on zoom level
      grid_size := CASE 
        WHEN zoom_level <= 8 THEN 1.0
        WHEN zoom_level <= 10 THEN 0.5
        WHEN zoom_level <= 12 THEN 0.1
        WHEN zoom_level <= 14 THEN 0.05
        ELSE 0.01
      END;
      
      RETURN QUERY
      SELECT 
        h.grid_lat,
        h.grid_lng,
        h.complaint_count,
        h.avg_severity,
        h.max_severity,
        h.pending_count,
        h.high_priority_count,
        h.last_24h_count,
        grid_size
      FROM heatmap_complaints_summary h
      WHERE h.grid_lat BETWEEN min_lat AND max_lat
        AND h.grid_lng BETWEEN min_lng AND max_lng
      ORDER BY h.complaint_count DESC
      LIMIT 1000;
    END;
    $$ LANGUAGE plpgsql;
    
    -- Function for real-time point queries (high zoom)
    CREATE OR REPLACE FUNCTION get_complaints_for_bounds(
      min_lat FLOAT,
      max_lat FLOAT,
      min_lng FLOAT,
      max_lng FLOAT,
      status_filter TEXT DEFAULT NULL,
      severity_filter INT DEFAULT NULL,
      limit_count INT DEFAULT 5000
    )
    RETURNS TABLE (
      id INT,
      lat FLOAT,
      lng FLOAT,
      severity INT,
      status TEXT,
      description TEXT,
      created_at TIMESTAMP,
      image_url TEXT
    ) AS $$
    BEGIN
      RETURN QUERY
      SELECT 
        c.id,
        ST_Y(c.location::geometry) as lat,
        ST_X(c.location::geometry) as lng,
        c.severity,
        c.status,
        c.description,
        c.created_at,
        c.image_url
      FROM complaints c
      WHERE ST_Y(c.location::geometry) BETWEEN min_lat AND max_lat
        AND ST_X(c.location::geometry) BETWEEN min_lng AND max_lng
        AND (status_filter IS NULL OR c.status = status_filter)
        AND (severity_filter IS NULL OR c.severity = severity_filter)
        AND c.status != 'RESOLVED'
      ORDER BY c.created_at DESC
      LIMIT limit_count;
    END;
    $$ LANGUAGE plpgsql;
    
    -- Function for density matrix (ultra-fast rendering)
    CREATE OR REPLACE FUNCTION get_density_matrix(
      min_lat FLOAT,
      max_lat FLOAT,
      min_lng FLOAT,
      max_lng FLOAT,
      grid_size INT DEFAULT 50
    )
    RETURNS TABLE (
      lat_idx INT,
      lng_idx INT,
      density INT,
      avg_severity FLOAT
    ) AS $$
    BEGIN
      RETURN QUERY
      WITH bounds AS (
        SELECT 
          min_lat as south,
          max_lat as north,
          min_lng as west,
          max_lng as east
      ),
      grid AS (
        SELECT 
          width_bucket(ST_Y(c.location::geometry), b.south, b.north, grid_size) - 1 as lat_idx,
          width_bucket(ST_X(c.location::geometry), b.west, b.east, grid_size) - 1 as lng_idx,
          c.severity
        FROM complaints c, bounds b
        WHERE ST_Y(c.location::geometry) BETWEEN b.south AND b.north
          AND ST_X(c.location::geometry) BETWEEN b.west AND b.east
          AND c.status != 'RESOLVED'
      )
      SELECT 
        lat_idx,
        lng_idx,
        COUNT(*) as density,
        AVG(severity) as avg_severity
      FROM grid
      GROUP BY lat_idx, lng_idx
      ORDER BY lat_idx, lng_idx;
    END;
    $$ LANGUAGE plpgsql;
  `;
  
  // Split and execute each function separately
  const functionStatements = functions.split(';').filter(stmt => stmt.trim());
  
  for (const stmt of functionStatements) {
    if (stmt.trim()) {
      try {
        await runQuery(functions);
      } catch (error) {
        console.warn(`  Function creation warning: ${error.message}`);
      }
    }
  }
  
  console.log('✓ Performance functions created');
}

async function analyzeAndOptimizeTables() {
  console.log('\n📈 Analyzing and optimizing tables...');
  
  // Update table statistics for query planner
  await runQuery('ANALYZE complaints;');
  await runQuery('ANALYZE users;');
  await runQuery('ANALYZE heatmap_complaints_summary;');
  
  // Set maintenance settings for better performance
  await runQuery(`
    ALTER TABLE complaints 
    SET (autovacuum_vacuum_scale_factor = 0.1, 
         autovacuum_analyze_scale_factor = 0.05);
  `);
  
  // Update maintenance_work_mem for large operations
  await runQuery('SET maintenance_work_mem = \'256MB\';');
  
  // Vacuum and analyze
  await runQuery('VACUUM ANALYZE complaints;');
  
  console.log('✓ Tables analyzed and optimized');
}

async function createCacheTable() {
  console.log('\n💾 Creating cache table for frequent queries...');
  
  await runQuery(`
    CREATE TABLE IF NOT EXISTS heatmap_cache (
      cache_key VARCHAR(255) PRIMARY KEY,
      cache_data JSONB NOT NULL,
      bounds_box BOX NOT NULL,
      zoom_level INT NOT NULL,
      filters_hash VARCHAR(64) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      expires_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP + INTERVAL '5 minutes',
      
      -- GiST index for spatial queries
      CONSTRAINT enforce_bounds_box CHECK (bounds_box IS NOT NULL)
    );
    
    CREATE INDEX IF NOT EXISTS idx_heatmap_cache_bounds 
    ON heatmap_cache USING GIST(bounds_box);
    

    CREATE INDEX IF NOT EXISTS idx_heatmap_cache_expires 
    ON heatmap_cache(expires_at);  
    
    CREATE INDEX IF NOT EXISTS idx_heatmap_cache_key_hash 
    ON heatmap_cache(filters_hash, zoom_level);
  `);
  // CREATE INDEX IF NOT EXISTS idx_heatmap_cache_expires 
  //  ON heatmap_cache(expires_at) WHERE expires_at < CURRENT_TIMESTAMP; 
  // Create cleanup function
  await runQuery(`
    CREATE OR REPLACE FUNCTION cleanup_expired_cache()
    RETURNS void AS $$
    BEGIN
      DELETE FROM heatmap_cache 
      WHERE expires_at < CURRENT_TIMESTAMP;
    END;
    $$ LANGUAGE plpgsql;
  `);
  
  console.log('✓ Cache table created');
}

async function testPerformance() {
  console.log('\n🧪 Testing performance improvements...');
  
  const tests = [
    {
      name: 'Bounding box query (city level)',
      query: `SELECT COUNT(*) FROM complaints WHERE ST_Y(location::geometry) BETWEEN 28.5 AND 28.7 AND ST_X(location::geometry) BETWEEN 77.1 AND 77.3`
    },
    {
      name: 'Heatmap grid query',
      query: `SELECT * FROM get_heatmap_for_bounds(28.5, 28.7, 77.1, 77.3, 12) LIMIT 100`
    },
    {
      name: 'Materialized view query',
      query: `SELECT COUNT(*) FROM heatmap_complaints_summary WHERE complaint_count > 5`
    },
    {
      name: 'Density matrix generation',
      query: `SELECT COUNT(*) FROM get_density_matrix(28.5, 28.7, 77.1, 77.3, 25)`
    }
  ];
  
  for (const test of tests) {
    try {
      console.log(`\nTesting: ${test.name}`);
      const start = Date.now();
      const result = await runQuery(test.query);
      const duration = Date.now() - start;
      console.log(`  Result: ${JSON.stringify(result.rows[0])}`);
      console.log(`  Time: ${duration}ms`);
      
      if (duration > 1000) {
        console.warn(`  ⚠️  Slow query (>1s)`);
      } else if (duration > 100) {
        console.log(`  ⚡ Acceptable performance`);
      } else {
        console.log(`  ✅ Excellent performance`);
      }
    } catch (error) {
      console.error(`  ✗ Test failed: ${error.message}`);
    }
  }
}

async function generateOptimizationReport() {
  console.log('\n📋 Generating optimization report...');
  
  const reportQueries = [
    {
      name: 'Total complaints',
      query: 'SELECT COUNT(*) as total FROM complaints'
    },
    {
      name: 'Spatial extent',
      query: 'SELECT MIN(ST_Y(location::geometry)) as min_lat, MAX(ST_Y(location::geometry)) as max_lat, MIN(ST_X(location::geometry)) as min_lng, MAX(ST_X(location::geometry)) as max_lng FROM complaints'
    },
    {
      name: 'Index usage',
      query: `SELECT schemaname, tablename, indexname, indexdef 
              FROM pg_indexes 
              WHERE schemaname = 'public' 
                AND tablename IN ('complaints', 'heatmap_complaints_summary')
              ORDER BY tablename, indexname`
    },
    {
      name: 'Table sizes',
      query: `SELECT 
                table_name,
                pg_size_pretty(pg_total_relation_size('public.' || table_name)) as total_size,
                pg_size_pretty(pg_relation_size('public.' || table_name)) as table_size,
                pg_size_pretty(pg_total_relation_size('public.' || table_name) - pg_relation_size('public.' || table_name)) as index_size
              FROM information_schema.tables 
              WHERE table_schema = 'public' 
                AND table_name IN ('complaints', 'heatmap_complaints_summary', 'heatmap_cache')
              ORDER BY pg_total_relation_size('public.' || table_name) DESC`
    }
  ];
  
  console.log('\n=== OPTIMIZATION REPORT ===\n');
  
  for (const report of reportQueries) {
    try {
      const result = await runQuery(report.query);
      console.log(`\n${report.name}:`);
      if (result.rows.length === 1) {
        const row = result.rows[0];
        Object.entries(row).forEach(([key, value]) => {
          console.log(`  ${key}: ${value}`);
        });
      } else {
        result.rows.forEach(row => {
          console.log(`  ${JSON.stringify(row)}`);
        });
      }
    } catch (error) {
      console.error(`  Error: ${error.message}`);
    }
  }
}

async function main() {
  console.log('🚀 Starting Heatmap Database Optimization');
  console.log('==========================================\n');
  
  try {
    // Test connection
    await runQuery('SELECT NOW() as start_time');
    
    // Run optimization steps
    await checkExistingIndexes();
    await createSpatialIndexes();
    await createHeatmapMaterializedView();
    await createPerformanceFunctions();
    await createCacheTable();
    await analyzeAndOptimizeTables();
    
    // Test and report
    await testPerformance();
    await generateOptimizationReport();
    
    console.log('\n==========================================');
    console.log('✅ Database optimization completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Schedule materialized view refresh (cron job):');
    console.log('   */5 * * * * psql -d mapzy -c "SELECT refresh_heatmap_summary();"');
    console.log('2. Implement Redis caching for even better performance');
    console.log('3. Monitor query performance with:');
    console.log('   SELECT * FROM pg_stat_statements ORDER BY total_time DESC LIMIT 10;');
    
  } catch (error) {
    console.error('\n❌ Optimization failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = {
  main,
  createSpatialIndexes,
  createHeatmapMaterializedView,
  refreshHeatmapSummary: async () => {
    await runQuery('SELECT refresh_heatmap_summary();');
  }
};