require('dotenv').config();
const db = require('./config/db');

async function updateDhule() {
    try {
        console.log('🔄 Updating Database with Dhule City Data...');

        // Strategy: UPDATE specific IDs if they exist, otherwise INSERT.
        // Assuming ID 1 exists (from initial seed)

        await db.execute(`
            UPDATE shops 
            SET shop_name = 'FPS-101 Jai Hind Store', 
                location = 'Deopur Main Rd, Dhule', 
                dealer_name = 'Patil Traders'
            WHERE id = 1
        `);
        console.log('✅ Updated Shop 1 (Deopur)');

        // Check for Shop 2
        const [s2] = await db.execute('SELECT id FROM shops WHERE shop_name LIKE "%Sakri Road%"');
        if (s2.length === 0) {
            await db.execute(`
                INSERT INTO shops (shop_name, location, dealer_name, rice_stock, wheat_stock, sugar_stock, oil_stock)
                VALUES ('FPS-102 Sakri Road Depot', 'Sakri Road, Near Bus Stand, Dhule', 'Suresh Wagh', 4500.00, 2800.00, 450.00, 180.00)
            `);
            console.log('✅ Inserted Shop 2');
        }

        // Check for Shop 3
        const [s3] = await db.execute('SELECT id FROM shops WHERE shop_name LIKE "%Mill Area%"');
        if (s3.length === 0) {
            await db.execute(`
                INSERT INTO shops (shop_name, location, dealer_name, rice_stock, wheat_stock, sugar_stock, oil_stock)
                VALUES ('FPS-103 Mill Area Center', 'Old Mill Compound, Dhule', 'Kamble Agencies', 6000.00, 4000.00, 600.00, 250.00)
            `);
            console.log('✅ Inserted Shop 3');
        }

        console.log('🎉 Dhule Data Update Complete');
        process.exit();
    } catch (err) {
        console.error('❌ Error updating data:', err);
        process.exit(1);
    }
}

updateDhule();
