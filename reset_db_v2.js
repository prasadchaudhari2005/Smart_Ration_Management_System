require('dotenv').config();
const fs = require('fs');
const mysql = require('mysql2/promise');

async function resetDatabase() {
    try {
        console.log('🔄 Connecting to MySQL...');

        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            multipleStatements: true
        });

        console.log('🔥 Dropping existing database "ration_system"...');
        await connection.query('DROP DATABASE IF EXISTS ration_system');

        console.log('📄 Reading schema.sql...');
        const schema = fs.readFileSync('schema.sql', 'utf8');

        console.log('🚀 Executing Schema (Recreating DB & Tables & Seeds)...');
        await connection.query(schema);

        console.log('✅ Database Reset & Seeded Successfully!');

        await connection.end();
        process.exit();

    } catch (err) {
        console.error('❌ Error resetting database:', err);
        process.exit(1);
    }
}

resetDatabase();
