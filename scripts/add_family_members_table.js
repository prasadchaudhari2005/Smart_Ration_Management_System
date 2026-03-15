const db = require('../config/db');

async function createFamilyMembersTable() {
    try {
        const conn = await db.getConnection();
        console.log("🔌 Connected to Database");

        // Create Table
        await conn.execute(`
            CREATE TABLE IF NOT EXISTS family_members (
                id INT AUTO_INCREMENT PRIMARY KEY,
                ration_card_number VARCHAR(20) NOT NULL,
                name VARCHAR(100) NOT NULL,
                aadhaar_number VARCHAR(12) UNIQUE NOT NULL,
                age INT,
                gender VARCHAR(10),
                relation VARCHAR(50),
                occupation VARCHAR(50),
                FOREIGN KEY (ration_card_number) REFERENCES ration_cards(card_number) ON DELETE CASCADE
            )
        `);
        console.log("✅ Table 'family_members' created successfully.");

        process.exit(0);
    } catch (err) {
        console.error("❌ Error:", err.message);
        process.exit(1);
    }
}

createFamilyMembersTable();
