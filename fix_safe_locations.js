require('dotenv').config();
const db = require('./config/db');

async function fixLocationsFinal() {
    try {
        console.log('📍 Applying "Safe" Landmark Locations for Google Maps...');

        const safeUpdates = [
            // FPS-101 (The one that failed in screenshot)
            {
                // Was: Shop 1, Raulwadi, Chittod Road...
                // New: Generic spot on Chittod Road
                query: 'FPS-101',
                loc: 'Chittod Road, Dhule, Maharashtra 424002'
            },
            {
                // FPS-102
                query: 'FPS-102',
                loc: 'Near Kumavat Hall, Sakri Road, Dhule, Maharashtra 424001'
            },
            {
                // FPS-103
                query: 'FPS-103',
                loc: 'Near Datta Mandir, Chittod Road, Dhule, Maharashtra 424001'
            },
            {
                // S.K.Wagh
                query: 'S.K.Wagh',
                loc: 'Gondur Naka, Chittod Road, Dhule, Maharashtra 424002'
            },
            // The new Chittod Road specific ones
            {
                query: 'Jay Gurudatt',
                loc: 'Chittod Road, near Water Tank, Dhule, Maharashtra 424002'
            },
            {
                query: 'New Jyotirling',
                loc: 'Chittod Road, Dhule, Maharashtra 424002'
            },
            {
                query: 'Yash Bhavesh',
                loc: 'Sambhappa Colony, Chittod Road, Dhule, Maharashtra 424002'
            }
        ];

        for (const shop of safeUpdates) {
            await db.execute(
                `UPDATE shops SET location = ? WHERE shop_name LIKE ?`,
                [shop.loc, `%${shop.query}%`]
            );
            console.log(`✅ Fixed: ${shop.query} -> ${shop.loc}`);
        }

        console.log('🎉 Locations Optimized for Google Maps Success');
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

fixLocationsFinal();
