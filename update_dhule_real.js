require('dotenv').config();
const db = require('./config/db');

async function updateDhuleReal() {
    try {
        console.log('🔄 Updating Database with REAL Dhule Shop Data...');

        // We will repurpose IDs 1, 2, 3 to keep it simple and clean.
        // Shop 1: S.K.Wagh Ration Shop (Khalane)
        await db.execute(`
            UPDATE shops 
            SET shop_name = 'S.K.Wagh Ration Shop', 
                location = 'Khalane, Dhule, Maharashtra 425407', 
                dealer_name = 'S.K. Wagh',
                rice_stock = 4200.00,
                wheat_stock = 2100.00
            WHERE id = 1
        `);
        console.log('✅ Updated Shop 1 (S.K.Wagh)');

        // Shop 2: Prakash Kirana Store (Railway Station Road)
        // Check if exists, update or insert
        const [s2] = await db.execute('SELECT id FROM shops WHERE shop_name LIKE "%Prakash%" OR id=2');
        if (s2.length > 0) {
            await db.execute(`
                UPDATE shops
                SET shop_name = 'Prakash Fair Price Shop',
                    location = 'Railway Station Road, Near Dr. Zende Hospital, Dhule',
                    dealer_name = 'Prakash Patil',
                    rice_stock = 3800.00,
                    wheat_stock = 1500.00
                WHERE id = 2
            `);
            console.log('✅ Updated Shop 2 (Prakash)');
        } else {
            await db.execute(`
                INSERT INTO shops (id, shop_name, location, dealer_name, rice_stock, wheat_stock, sugar_stock, oil_stock)
                VALUES (2, 'Prakash Fair Price Shop', 'Railway Station Road, Near Dr. Zende Hospital, Dhule', 'Prakash Patil', 3800.00, 1500.00, 400.00, 100.00)
            `);
            console.log('✅ Inserted Shop 2 (Prakash)');
        }

        // Shop 3: Adishakti Swast Dhanya Dukan
        const [s3] = await db.execute('SELECT id FROM shops WHERE shop_name LIKE "%Adishakti%" OR id=3');
        if (s3.length > 0) {
            await db.execute(`
                UPDATE shops
                SET shop_name = 'Adishakti Swast Dhanya Dukan',
                    location = 'Deopur, Dhule, Maharashtra 424002',
                    dealer_name = 'Mrs. Anjali Deshmukh',
                    rice_stock = 5500.00,
                    wheat_stock = 3000.00
                WHERE id = 3
            `);
            console.log('✅ Updated Shop 3 (Adishakti)');
        } else {
            await db.execute(`
                INSERT INTO shops (id, shop_name, location, dealer_name, rice_stock, wheat_stock, sugar_stock, oil_stock)
                VALUES (3, 'Adishakti Swast Dhanya Dukan', 'Deopur, Dhule, Maharashtra 424002', 'Mrs. Anjali Deshmukh', 5500.00, 3000.00, 600.00, 200.00)
            `);
            console.log('✅ Inserted Shop 3 (Adishakti)');
        }

        // Shop 4: Shiv Krupa General (New)
        const [s4] = await db.execute('SELECT id FROM shops WHERE shop_name LIKE "%Shiv Krupa%" OR id=4');
        if (s4.length === 0) {
            await db.execute(`
                INSERT INTO shops (id, shop_name, location, dealer_name, rice_stock, wheat_stock, sugar_stock, oil_stock)
                VALUES (4, 'Shiv Krupa Fair Price Shop', 'Agra Road, Dhule, Maharashtra 424001', 'Rajendra Shinde', 3000.00, 1200.00, 300.00, 150.00)
            `);
            console.log('✅ Inserted Shop 4 (Shiv Krupa)');
        }

        console.log('🎉 Real Dhule Data Update Complete');
        process.exit();
    } catch (err) {
        console.error('❌ Error updating data:', err);
        process.exit(1);
    }
}

updateDhuleReal();
