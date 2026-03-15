const db = require('./config/db');

(async () => {
    try {
        await db.execute(`
            CREATE TABLE IF NOT EXISTS appointments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                shop_id INT NOT NULL,
                user_id INT NOT NULL,
                slot_time DATETIME NOT NULL,
                token_id VARCHAR(20) NOT NULL UNIQUE,
                status ENUM('Booked', 'Completed', 'Missed') DEFAULT 'Booked',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (shop_id) REFERENCES shops(id),
                FOREIGN KEY (user_id) REFERENCES users(id)
            );
        `);
        console.log("✅ Appointments table created successfully.");
        process.exit();
    } catch (err) {
        console.error("❌ Error creating table:", err);
        process.exit(1);
    }
})();
