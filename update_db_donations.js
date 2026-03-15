const db = require('./config/db');

(async () => {
    try {
        await db.execute(`
            CREATE TABLE IF NOT EXISTS donations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                rice_donate DECIMAL(10,2) DEFAULT 0,
                wheat_donate DECIMAL(10,2) DEFAULT 0,
                ngo_name VARCHAR(100) DEFAULT 'PM Care Fund',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );
        `);
        console.log("✅ Donations table created successfully.");
        process.exit();
    } catch (err) {
        console.error("❌ Error creating table:", err);
        process.exit(1);
    }
})();
