const db = require('./config/db');

async function addShirudShop() {
    try {
        console.log('🔄 Adding Test Shop in Shirud...');

        await db.execute(`
            INSERT INTO shops (shop_name, location, dealer_name, rice_stock, wheat_stock, sugar_stock, oil_stock, latitude, longitude)
            VALUES 
            ('FPS-405 Gramin Ration Store', 'Main Bazaar Pet, Shirud, Dhule', 'Rameshwar Patil', 3500.00, 2000.00, 300.00, 100.00, 20.833, 74.883)
        `);

        console.log('✅ Added Shop in Shirud successfully.');
        process.exit(0);

    } catch (err) {
        console.error('❌ Failed to add shop:', err);
        process.exit(1);
    }
}

addShirudShop();
