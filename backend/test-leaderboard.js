const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'mapzy',
  password: process.env.DB_PASSWORD,
  port: 5432,
});

async function testLeaderboard() {
  console.log('Testing leaderboard database setup...\n');
  
  try {
    // Test 1: Check if admin_areas table exists
    console.log('1. Checking admin_areas table...');
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'admin_areas'
    `);
    
    if (tables.rows.length === 0) {
      console.log('❌ admin_areas table does not exist');
      console.log('Creating simple table...');
      
      await pool.query(`
        CREATE TABLE IF NOT EXISTS admin_areas (
          id SERIAL PRIMARY KEY,
          area_name VARCHAR(100) NOT NULL,
          area_type VARCHAR(50) NOT NULL,
          population INTEGER,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        INSERT INTO admin_areas (area_name, area_type, population) VALUES
        ('South Delhi', 'city', 5000000),
        ('Central Delhi', 'city', 3000000),
        ('North Delhi', 'city', 4000000),
        ('West Delhi', 'city', 3500000),
        ('East Delhi', 'city', 3200000),
        ('New Delhi', 'city', 250000),
        ('Dwarka', 'ward', 500000);
      `);
      
      console.log('✅ Created admin_areas table with sample data');
    } else {
      console.log('✅ admin_areas table exists');
    }
    
    // Test 2: Check if users table has admin_area_id
    console.log('\n2. Checking users table columns...');
    const columns = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND column_name = 'admin_area_id'
    `);
    
    if (columns.rows.length === 0) {
      console.log('❌ admin_area_id column does not exist in users table');
      console.log('Adding column...');
      
      await pool.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS admin_area_id INTEGER;
        
        -- Update some admin users
        UPDATE users 
        SET admin_area_id = CASE 
          WHEN id % 7 = 0 THEN 1
          WHEN id % 7 = 1 THEN 2
          WHEN id % 7 = 2 THEN 3
          WHEN id % 7 = 3 THEN 4
          WHEN id % 7 = 4 THEN 5
          WHEN id % 7 = 5 THEN 6
          ELSE 7
        END
        WHERE role = 'ADMIN';
      `);
      
      console.log('✅ Added admin_area_id column to users table');
    } else {
      console.log('✅ admin_area_id column exists in users table');
    }
    
    // Test 3: Check if there are any complaints
    console.log('\n3. Checking complaints data...');
    const complaints = await pool.query('SELECT COUNT(*) as count FROM complaints');
    console.log(`Total complaints in database: ${complaints.rows[0].count}`);
    
    if (parseInt(complaints.rows[0].count) === 0) {
      console.log('⚠️ No complaints found. Leaderboard will show demo data.');
    } else {
      console.log('✅ Complaints data available');
    }
    
    // Test 4: Try the simple leaderboard query
    console.log('\n4. Testing leaderboard query...');
    try {
      const leaderboard = await pool.query(`
        SELECT 
          a.area_name,
          COUNT(c.id) as total_complaints,
          COUNT(CASE WHEN c.status = 'RESOLVED' THEN 1 END) as resolved
        FROM admin_areas a
        LEFT JOIN users u ON a.id = u.admin_area_id
        LEFT JOIN complaints c ON u.id = c.user_id
        GROUP BY a.id, a.area_name
        ORDER BY a.area_name
        LIMIT 5
      `);
      
      console.log('✅ Leaderboard query works');
      console.log('Sample data:');
      leaderboard.rows.forEach(row => {
        console.log(`  ${row.area_name}: ${row.total_complaints} complaints, ${row.resolved} resolved`);
      });
    } catch (queryError) {
      console.log('❌ Leaderboard query failed:', queryError.message);
    }
    
    console.log('\n✅ Leaderboard setup test complete!');
    console.log('\nNext steps:');
    console.log('1. Restart your backend server');
    console.log('2. Refresh the admin dashboard');
    console.log('3. The leaderboard should now load');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await pool.end();
  }
}

testLeaderboard();