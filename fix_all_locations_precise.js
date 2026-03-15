require('dotenv').config();
const db = require('./config/db');

async function fixAllLocations() {
    try {
        console.log('📍 Starting Precision Location Fix for Chittod Road Area...');

        const updates = [
            // Original Shops - Relocating closer to city center/Chittod Road axis
            {
                name: 'FPS-101 Jai Hind Ration Store',
                loc: 'Near Jai Hind High School, Deopur, Dhule, Maharashtra 424002'
                // Deopur is <3km from Chittod Road
            },
            {
                name: 'FPS-102 Sakri Road Depot',
                loc: 'Near Kumavat Hall, Sakri Road, Dhule, Maharashtra 424001'
                // Specify Kumavat Hall to anchor it to the city end of Sakri Road, avoiding the highway logic
            },
            {
                name: 'FPS-103 Mill Area Center',
                loc: 'Chittod Road, Near Datta Mandir, Dhule, Maharashtra 424001'
                // Relocating "Mill Area" to be explicitly ON Chittod Road near a landmark
            },
            // The S.K. Wagh shop that was 40km away - Moving it to Chittod Road
            {
                name: 'S.K.Wagh Ration Shop',
                loc: 'Plot No 44, Chittod Road, Near Gondur Naka, Dhule, Maharashtra 424002'
            },

            // New Chittod Road Shops - Ensuring precision
            {
                name: 'FPS-101 Jay Gurudatt Ration Store',
                loc: 'Shop 1, Raulwadi, Chittod Road, Dhule, Maharashtra 424006'
            },
            {
                name: 'FPS-102 New Jyotirling Provision',
                loc: 'Sambhappa Colony, Chittod Road, Dhule, Maharashtra 424006'
            },
            {
                name: 'FPS-103 Yash Bhavesh General',
                loc: 'Siddharth Nagar, Chittod Road, Dhule, Maharashtra 424006'
            }
        ];

        for (const shop of updates) {
            // Using fuzzy matching for shop name to catch variations
            await db.execute(
                `UPDATE shops SET location = ? WHERE shop_name LIKE ?`,
                [shop.loc, `%${shop.name.split(' ')[0]}%`] // Match by first word (FPS-101, S.K.Wagh, etc)
            );
            console.log(`✅ Updated ${shop.name} -> ${shop.loc}`);
        }

        console.log('🎉 All Shops now Anchored to Dhule City / Chittod Road');
        process.exit();
    } catch (err) {
        console.error('❌ Error:', err);
        process.exit(1);
    }
}

fixAllLocations();
