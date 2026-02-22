require('dotenv').config();

console.log('🔍 Diagnosing Database Connection');
console.log('=================================');

console.log('\n📋 Environment Variables:');
console.log(`DB_HOST: ${process.env.DB_HOST || '(not set)'}`);
console.log(`DB_PORT: ${process.env.DB_PORT || '(not set)'}`);
console.log(`DB_NAME: ${process.env.DB_NAME || '(not set)'}`);
console.log(`DB_USER: ${process.env.DB_USER || '(not set)'}`);
console.log(`DATABASE_URL: ${process.env.DATABASE_URL ? '***SET***' : '(not set)'}`);

console.log('\n🔌 Testing connection with different configurations...');

// Test with different connection methods
const { Pool } = require('pg');

const connectionTests = [
  {
    name: 'Using DATABASE_URL',
    config: { connectionString: process.env.DATABASE_URL }
  },
  {
    name: 'Using individual parameters',
    config: {
      user: process.env.DB_USER || 'postgres',
      host: process.env.DB_HOST || 'localhost',
      database: process.env.DB_NAME || 'mapzy',
      password: process.env.DB_PASSWORD || 'satyam4db',
      port: process.env.DB_PORT || 5432,
      connectionTimeoutMillis: 5000
    }
  },
  {
    name: 'Default PostgreSQL',
    config: {
      user: 'postgres',
      host: 'localhost',
      database: 'postgres',
      port: 5432,
      connectionTimeoutMillis: 5000
    }
  }
];

async function testConnection(config, name) {
  console.log(`\nTesting: ${name}`);
  const pool = new Pool(config);
  
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as time, version() as version');
    console.log('✅ Connected successfully!');
    console.log(`   Time: ${result.rows[0].time}`);
    console.log(`   PostgreSQL: ${result.rows[0].version.split(',')[0]}`);
    
    // Test if mapzy database exists
    const dbResult = await client.query(
      "SELECT datname FROM pg_database WHERE datname = $1", 
      [process.env.DB_NAME || 'mapzy']
    );
    
    if (dbResult.rows.length > 0) {
      console.log(`✅ Database '${process.env.DB_NAME || 'mapzy'}' exists`);
    } else {
      console.log(`⚠️ Database '${process.env.DB_NAME || 'mapzy'}' does NOT exist`);
    }
    
    client.release();
    return true;
  } catch (error) {
    console.log(`❌ Connection failed: ${error.message}`);
    return false;
  } finally {
    await pool.end();
  }
}

async function main() {
  let connected = false;
  
  for (const test of connectionTests) {
    connected = await testConnection(test.config, test.name);
    if (connected) break;
  }
  
  if (!connected) {
    console.log('\n🚨 No connection succeeded. Please check:');
    console.log('1. Is PostgreSQL installed and running?');
    console.log('2. Check: "sudo service postgresql status" (Linux/Mac)');
    console.log('   Or: "pg_ctl -D /usr/local/var/postgres status" (Mac Homebrew)');
    console.log('   Or: check Services in Windows');
    console.log('3. Try starting PostgreSQL: "pg_ctl start -D /usr/local/var/postgres"');
    console.log('4. Verify credentials in .env file');
  } else {
    console.log('\n✅ Database connection successful!');
  }
}

main().catch(console.error);