const db = require('../config/db');

async function fixAadhaarConstraint() {
    try {
        const conn = await db.getConnection();
        console.log("🔌 Connected to Database");

        console.log("🛠️  Altering 'users' table to allow NULL for 'aadhaar_number'...");

        // Remove NOT NULL constraint
        await conn.execute('ALTER TABLE users MODIFY aadhaar_number VARCHAR(12) NULL');

        console.log("✅ 'aadhaar_number' is now nullable.");
        process.exit(0);

    } catch (err) {
        console.error("❌ Error:", err.message);
        process.exit(1);
    }
}

fixAadhaarConstraint();
