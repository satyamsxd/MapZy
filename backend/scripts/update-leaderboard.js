const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'mapzy',
  password: process.env.DB_PASSWORD || 'satyam4db',
  port: process.env.DB_PORT || 5432,
});

async function updateLeaderboard() {
  try {
    console.log('Starting leaderboard update...', new Date().toISOString());
    
    // Call the stored procedure
    await pool.query('CALL update_monthly_leaderboard()');
    
    console.log('Leaderboard updated successfully');
    
  } catch (error) {
    console.error('Leaderboard update failed:', error);
  } finally {
    await pool.end();
  }
}

// Run if called directly
if (require.main === module) {
  updateLeaderboard();
}

module.exports = updateLeaderboard;