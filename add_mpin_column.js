require('dotenv').config();
const mysql = require('mysql2/promise');

async function addMpinColumn() {
    try {
        const pool = mysql.createPool({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD || process.env.DB_PASS, // Handle both potential var names
            database: process.env.DB_NAME
        });

        // Check if column exists
        const [rows] = await pool.query(`SHOW COLUMNS FROM users LIKE 'mpin'`);
        if (rows.length === 0) {
            await pool.query('ALTER TABLE users ADD COLUMN mpin VARCHAR(255) DEFAULT NULL');
            console.log('✅ MPIN column added successfully');
        } else {
            console.log('ℹ️  MPIN column already exists');
        }
        process.exit(0);
    } catch (err) {
        console.error('❌ Error adding MPIN column:', err.message);
        process.exit(1);
    }
}

addMpinColumn();
