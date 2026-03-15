require('dotenv').config();
const db = require('./config/db');

async function addChittodShops() {
    try {
        console.log('🔄 Adding Chittod Road Shops to Database...');

        // We will add new shops with IDs 101, 102, 103 to distinguish them.

        // Shop 1: Jay Gurudatt Kirana (Chittod Road)
        await db.execute(`
            INSERT INTO shops (shop_name, location, dealer_name, rice_stock, wheat_stock, sugar_stock, oil_stock)
            VALUES 
            ('FPS-101 Jay Gurudatt Ration Store', 'Shop No 1, Raulwadi, Chitod Road, Dhule - 424006', 'Ramesh Raul', 4500.00, 2200.00, 300.00, 100.00)
        `);
        console.log('✅ Added Jay Gurudatt (Chittod Road)');

        // Shop 2: New Jyotirling Provision (Chittod Road)
        await db.execute(`
            INSERT INTO shops (shop_name, location, dealer_name, rice_stock, wheat_stock, sugar_stock, oil_stock)
            VALUES 
            ('FPS-102 New Jyotirling Provision', 'Sambhappa Colony, Chitod Road, Bhaiji Nagar, Dhule - 424006', 'Sanjay Patil', 5200.00, 2800.00, 450.00, 150.00)
        `);
        console.log('✅ Added New Jyotirling (Bhaiji Nagar)');

        // Shop 3: Yash Bhavesh General (Siddharth Nagar, Chittod Road)
        await db.execute(`
            INSERT INTO shops (shop_name, location, dealer_name, rice_stock, wheat_stock, sugar_stock, oil_stock)
            VALUES 
            ('FPS-103 Yash Bhavesh General', 'Shop 45, Siddharth Nagar, Chittod Road, Dhule - 424006', 'Bhavesh Shinde', 3800.00, 1900.00, 250.00, 80.00)
        `);
        console.log('✅ Added Yash Bhavesh (Siddharth Nagar)');

        console.log('🎉 Chittod Road Shops Added Successfully');
        process.exit();
    } catch (err) {
        console.error('❌ Error updating data:', err);
        process.exit(1);
    }
}

addChittodShops();
