const db = require('../config/db');

async function addShopkeepers() {
    try {
        console.log('Adding Shopkeepers...');

        // Shop 2: S.K. Wagh
        await db.execute(`
            INSERT IGNORE INTO users (name, aadhaar_number, mobile_number, role, shop_id, password) 
            VALUES (?, ?, ?, ?, ?, ?)
        `, ['Shopkeeper Two', '888888888888', '9876543211', 'shopkeeper', 2, 'password123']);

        // Shop 3: Shivkrupa Kirana
        await db.execute(`
            INSERT IGNORE INTO users (name, aadhaar_number, mobile_number, role, shop_id, password) 
            VALUES (?, ?, ?, ?, ?, ?)
        `, ['Shopkeeper Three', '777777777777', '9876543212', 'shopkeeper', 3, 'password123']);

        console.log('✅ Shopkeepers added successfully.');
        process.exit();
    } catch (err) {
        console.error('❌ Error:', err);
        process.exit(1);
    }
}

addShopkeepers();
