const db = require('./config/db');

async function migrateShops() {
    try {
        console.log('🔄 Starting Migration: Adding Geo-coordinates to Shops Table...');

        // 1. Add Columns if not exist
        try {
            await db.execute('ALTER TABLE shops ADD COLUMN latitude DECIMAL(10,8), ADD COLUMN longitude DECIMAL(11,8)');
            console.log('✅ Added latitude/longitude columns.');
        } catch (err) {
            if (err.code === 'ER_DUP_FIELDNAME') {
                console.log('ℹ️ Columns already exist.');
            } else {
                throw err;
            }
        }

        // 2. Update Shop 1
        await db.execute(`
            UPDATE shops SET latitude = 20.901614, longitude = 74.775836 WHERE id = 1
        `);
        console.log('✅ Updated Shop 1 coordinates');

        // 3. Update Shop 2
        await db.execute(`
            UPDATE shops SET latitude = 20.914845, longitude = 74.780123 WHERE id = 2
        `);
        console.log('✅ Updated Shop 2 coordinates');

        // 4. Update Shop 3
        await db.execute(`
            UPDATE shops SET latitude = 20.895432, longitude = 74.769876 WHERE id = 3
        `);
        console.log('✅ Updated Shop 3 coordinates');

        console.log('🎉 Migration Completed Successfully!');
        process.exit(0);

    } catch (err) {
        console.error('❌ Migration Failed:', err);
        process.exit(1);
    }
}

migrateShops();
