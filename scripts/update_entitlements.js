const db = require('../config/db');

async function updateEntitlements() {
    try {
        console.log('Updating Entitlement Base Limits...');

        // Set base limits for ALL card types to support per-person calculation
        // Rice=5, Wheat=5, Sugar=1, Oil=1

        const updates = [
            'UPDATE entitlements SET rice_limit = 5, wheat_limit = 5, sugar_limit = 1, oil_limit = 1'
        ];

        for (const sql of updates) {
            const [result] = await db.execute(sql);
            console.log(`Executed: ${sql}`);
            console.log(`Changed Rows: ${result.changedRows}`);
        }

        console.log('✅ Entitlements updated successfully.');

    } catch (err) {
        console.error('Error updating entitlements:', err);
    } finally {
        process.exit();
    }
}

updateEntitlements();
