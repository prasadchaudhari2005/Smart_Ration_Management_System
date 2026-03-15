const db = require('../config/db');

async function addEmailSupport() {
    try {
        const conn = await db.getConnection();
        console.log("🔌 Connected to Database");

        // 1. Check if email column exists
        try {
            await conn.execute('SELECT email FROM users LIMIT 1');
            console.log("ℹ️ Email column already exists.");
        } catch (err) {
            console.log("🚧 Email column not found. Adding it...");
            await conn.execute('ALTER TABLE users ADD COLUMN email VARCHAR(255) UNIQUE AFTER mobile_number');
            console.log("✅ Use 'email' column added.");
        }

        // 2. Update Admin Email
        // Assuming current admin is the one with role 'admin'
        const [admins] = await conn.execute('SELECT * FROM users WHERE role = "admin" LIMIT 1');
        if (admins.length > 0) {
            const admin = admins[0];
            await conn.execute('UPDATE users SET email = ? WHERE id = ?', ['admin@gmail.com', admin.id]);
            console.log(`✅ Admin (ID: ${admin.id}) email updated to admin@gmail.com`);
        } else {
            // Create Admin if not exists (Fallback)
            const bcrypt = require('bcryptjs');
            const hash = await bcrypt.hash('password123', 10);
            await conn.execute(`INSERT INTO users (name, aadhaar_number, mobile_number, email, role, password) VALUES ('District Officer', '000000000000', '0000000000', 'admin@gmail.com', 'admin', ?)`, [hash]);
            console.log("✅ Admin user created with email.");
        }

        // 3. Update Shopkeeper Email
        // Warning: This updates ALL shopkeepers if we aren't careful, but request implies specific accounts.
        // We will update the seed shopkeeper.
        const [shops] = await conn.execute('SELECT * FROM users WHERE role = "shopkeeper" LIMIT 1');
        if (shops.length > 0) {
            const shopkeeper = shops[0];
            await conn.execute('UPDATE users SET email = ? WHERE id = ?', ['shopkepper@gmail.com', shopkeeper.id]);
            console.log(`✅ Shopkeeper (ID: ${shopkeeper.id}) email updated to shopkepper@gmail.com`);
        } else {
            console.log("⚠️ No shopkeeper found to update.");
        }

        console.log("🎉 Database updated successfully.");
        process.exit(0);

    } catch (err) {
        console.error("❌ Error:", err.message);
        process.exit(1);
    }
}

addEmailSupport();
