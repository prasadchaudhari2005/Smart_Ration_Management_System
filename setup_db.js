const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function setupDatabase() {
    try {
        console.log('🔄 Connecting to MySQL server...');
        // Connect without database selected first
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            multipleStatements: true
        });

        console.log('✅ Connected to MySQL Server');

        const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
        console.log('📄 Reading schema.sql...');

        await connection.query(schemaSql);
        console.log('✅ Database Schema & Seed Data executed successfully!');

        await connection.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error initializing database:', error.message);
        if (error.code === 'ER_ACCESS_DENIED_ERROR') {
            console.error('👉 Check your DB_PASSWORD in the .env file.');
        }
        process.exit(1);
    }
}

setupDatabase();
