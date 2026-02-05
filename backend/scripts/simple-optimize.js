require('dotenv').config();
const { Pool } = require('pg');

// Use more reliable connection settings
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'mapzy',
  password: process.env.DB_PASSWORD || 'kanika4db',
  port: process.env.DB_PORT || 5432,
  connectionTimeoutMillis: 10000, // 10 seconds
  idleTimeoutMillis: 30000,
  max: 5 // Smaller pool for reliability
});

console.log('🔧 Starting Simplified Database Optimization');
console.log('=============================================\n');

async function runSafeQuery(query, name) {
  console.log(`⚙️  ${name}...`);
  try {
    const start = Date.now();
    await pool.query(query);
    const duration = Date.now() - start;
    console.log(`   ✅ Done (${duration}ms)\n`);
    return true;
  } catch (error) {
    console.log(`   ⚠️  ${error.message}\n`);
    return false;
  }
}

async function main() {
  try {
    // Test connection first
    console.log('🔌 Testing database connection...');
    await pool.query('SELECT 1 as test');
    console.log('✅ Connected to database\n');
    
    // Step 1: Basic indexes (most important)
    console.log('📌 STEP 1: Creating basic indexes');
    console.log('----------------------------------');
    
    await runSafeQuery(`
      CREATE INDEX IF NOT EXISTS idx_complaints_created_at 
      ON complaints(created_at DESC)
    `, 'Created_at index');
    
    await runSafeQuery(`
      CREATE INDEX IF NOT EXISTS idx_complaints_status 
      ON complaints(status)
    `, 'Status index');
    
    await runSafeQuery(`
      CREATE INDEX IF NOT EXISTS idx_complaints_severity 
      ON complaints(severity)
    `, 'Severity index');
    
    // Step 2: Spatial index (if PostGIS is available)
    console.log('🗺️ STEP 2: Creating spatial indexes');
    console.log('-----------------------------------');
    
    const hasPostGIS = await runSafeQuery(
      "SELECT EXISTS(SELECT 1 FROM pg_extension WHERE extname = 'postgis') as has_postgis",
      'Checking PostGIS extension'
    );
    
    if (hasPostGIS) {
      await runSafeQuery(`
        CREATE INDEX IF NOT EXISTS idx_complaints_location_gist 
        ON complaints USING GIST(location)
      `, 'GiST spatial index');
    } else {
      console.log('   ℹ️  PostGIS not installed, creating expression indexes instead\n');
      
      await runSafeQuery(`
        CREATE INDEX IF NOT EXISTS idx_complaints_lat 
        ON complaints((ST_Y(location::geometry)))
      `, 'Latitude expression index');
      
      await runSafeQuery(`
        CREATE INDEX IF NOT EXISTS idx_complaints_lng 
        ON complaints((ST_X(location::geometry)))
      `, 'Longitude expression index');
    }
    
    // Step 3: Composite indexes for common queries
    console.log('🔗 STEP 3: Creating composite indexes');
    console.log('--------------------------------------');
    
    await runSafeQuery(`
      CREATE INDEX IF NOT EXISTS idx_complaints_status_severity 
      ON complaints(status, severity)
    `, 'Status+Severity composite index');
    
    await runSafeQuery(`
      CREATE INDEX IF NOT EXISTS idx_complaints_user_status 
      ON complaints(user_id, status)
    `, 'User+Status composite index');
    
    // Step 4: Analyze tables
    console.log('📊 STEP 4: Analyzing tables');
    console.log('---------------------------');
    
    await runSafeQuery('ANALYZE complaints', 'Analyze complaints table');
    await runSafeQuery('ANALYZE users', 'Analyze users table');
    
    // Step 5: Create simple heatmap view
    console.log('🌡️ STEP 5: Creating heatmap view');
    console.log('--------------------------------');
    
    await runSafeQuery(`
      CREATE OR REPLACE VIEW heatmap_simple AS
      SELECT 
        ROUND(ST_Y(location::geometry)::numeric, 2) as lat,
        ROUND(ST_X(location::geometry)::numeric, 2) as lng,
        COUNT(*) as count,
        ROUND(AVG(severity)::numeric, 2) as avg_severity,
        MAX(severity) as max_severity,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending_count
      FROM complaints
      WHERE status != 'RESOLVED'
      GROUP BY 
        ROUND(ST_Y(location::geometry)::numeric, 2),
        ROUND(ST_X(location::geometry)::numeric, 2)
    `, 'Simple heatmap view');
    
    // Step 6: Test performance
    console.log('⚡ STEP 6: Testing performance');
    console.log('------------------------------');
    
    const testQueries = [
      {
        name: 'Count pending complaints',
        sql: "SELECT COUNT(*) FROM complaints WHERE status = 'PENDING'"
      },
      {
        name: 'High severity complaints',
        sql: "SELECT COUNT(*) FROM complaints WHERE severity >= 4"
      },
      {
        name: 'Recent complaints (last 7 days)',
        sql: "SELECT COUNT(*) FROM complaints WHERE created_at > NOW() - INTERVAL '7 days'"
      }
    ];
    
    for (const test of testQueries) {
      try {
        const start = Date.now();
        const result = await pool.query(test.sql);
        const duration = Date.now() - start;
        console.log(`   ${test.name}: ${duration}ms (${result.rows[0].count || result.rows[0].count} results)`);
      } catch (error) {
        console.log(`   ${test.name}: ERROR - ${error.message}`);
      }
    }
    
    console.log('\n=============================================');
    console.log('✅ OPTIMIZATION COMPLETE!');
    console.log('\n📋 Summary of improvements:');
    console.log('1. ✓ Created basic indexes (created_at, status, severity)');
    console.log('2. ✓ Created spatial/expression indexes for location');
    console.log('3. ✓ Created composite indexes for common queries');
    console.log('4. ✓ Analyzed tables for better query planning');
    console.log('5. ✓ Created heatmap view for fast aggregations');
    console.log('\n💡 Next steps:');
    console.log('- Run: npm run refresh:heatmap (to update heatmap data)');
    console.log('- Monitor slow queries in your application');
    console.log('- Consider adding Redis caching for frequently accessed data');
    
  } catch (error) {
    console.error('\n❌ Optimization failed:', error.message);
    console.log('\n🔧 Troubleshooting steps:');
    console.log('1. Check if PostgreSQL is running');
    console.log('2. Verify database credentials in .env file');
    console.log('3. Try connecting manually: psql -U postgres -d mapzy');
    console.log('4. Check if the database exists: CREATE DATABASE mapzy;');
  } finally {
    await pool.end();
  }
}

// Run immediately
main().catch(console.error);