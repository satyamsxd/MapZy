const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'mapzy',
  password: process.env.DB_PASSWORD || 'kanika4db',
  port: process.env.DB_PORT || 5432,
});

async function runOptimization() {
  console.log('🔧 Starting quick database optimization...\n');
  
  const optimizations = [
    {
      name: 'Create spatial GiST index',
      sql: `CREATE INDEX IF NOT EXISTS idx_complaints_location_gist ON complaints USING GIST(location)`
    },
    {
      name: 'Create created_at index',
      sql: `CREATE INDEX IF NOT EXISTS idx_complaints_created_at ON complaints(created_at DESC)`
    },
    {
      name: 'Create status index',
      sql: `CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status) WHERE status != 'RESOLVED'`
    },
    {
      name: 'Create severity index',
      sql: `CREATE INDEX IF NOT EXISTS idx_complaints_severity ON complaints(severity) WHERE severity >= 3`
    },
    {
      name: 'Create lat/lng expression indexes',
      sql: `
        CREATE INDEX IF NOT EXISTS idx_complaints_lat ON complaints((ST_Y(location::geometry)));
        CREATE INDEX IF NOT EXISTS idx_complaints_lng ON complaints((ST_X(location::geometry)));
      `
    },
    {
      name: 'Create composite index for common queries',
      sql: `CREATE INDEX IF NOT EXISTS idx_complaints_status_severity_created ON complaints(status, severity, created_at DESC) WHERE status != 'RESOLVED'`
    },
    {
      name: 'Analyze tables for query planner',
      sql: `ANALYZE complaints; ANALYZE users;`
    }
  ];
  
  for (const opt of optimizations) {
    try {
      console.log(`⚙️  ${opt.name}...`);
      await pool.query(opt.sql);
      console.log(`   ✅ Done\n`);
    } catch (error) {
      console.log(`   ⚠️  Warning: ${error.message}\n`);
    }
  }
  
  // Create a simple heatmap view
  console.log('📊 Creating heatmap summary view...');
  try {
    await pool.query(`
      CREATE OR REPLACE VIEW heatmap_summary AS
      SELECT 
        FLOOR(ST_Y(location::geometry) * 100) as grid_y,
        FLOOR(ST_X(location::geometry) * 100) as grid_x,
        COUNT(*) as count,
        AVG(severity) as avg_severity,
        MAX(severity) as max_severity,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending
      FROM complaints
      WHERE status != 'RESOLVED'
      GROUP BY 
        FLOOR(ST_Y(location::geometry) * 100),
        FLOOR(ST_X(location::geometry) * 100);
    `);
    console.log('   ✅ Heatmap view created\n');
  } catch (error) {
    console.log(`   ⚠️  Could not create view: ${error.message}\n`);
  }
  
  // Test performance
  console.log('🧪 Testing query performance...');
  const testQueries = [
    `SELECT COUNT(*) FROM complaints WHERE status = 'PENDING'`,
    `SELECT COUNT(*) FROM complaints WHERE severity >= 4`,
    `EXPLAIN ANALYZE SELECT * FROM complaints WHERE ST_Y(location::geometry) BETWEEN 28.6 AND 28.62 AND ST_X(location::geometry) BETWEEN 77.2 AND 77.22 LIMIT 100`
  ];
  
  for (let i = 0; i < testQueries.length; i++) {
    try {
      const start = Date.now();
      const result = await pool.query(testQueries[i]);
      const time = Date.now() - start;
      console.log(`   Query ${i + 1}: ${time}ms`);
    } catch (error) {
      console.log(`   Query ${i + 1} failed: ${error.message}`);
    }
  }
  
  console.log('\n✅ Optimization complete!');
  console.log('\n📋 Summary of improvements:');
  console.log('1. Spatial GiST index for location queries');
  console.log('2. Indexes on created_at, status, severity');
  console.log('3. Expression indexes for lat/lng');
  console.log('4. Composite index for common filter combinations');
  console.log('5. Heatmap summary view for fast aggregation');
  
  await pool.end();
}

// Execute immediately
runOptimization().catch(console.error);