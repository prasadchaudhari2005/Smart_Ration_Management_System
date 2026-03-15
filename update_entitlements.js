const db = require('./config/db');

(async () => {
    try {
        console.log("Updating Entitlements...");

        // Update PHH: Oil=1.00
        await db.execute(`
            UPDATE entitlements 
            SET rice_limit = 5.00, wheat_limit = 2.00, sugar_limit = 1.00, oil_limit = 1.00 
            WHERE card_type = 'PHH'
        `);

        // Update AAY: Oil=1.00
        await db.execute(`
            UPDATE entitlements 
            SET rice_limit = 25.00, wheat_limit = 10.00, sugar_limit = 1.00, oil_limit = 1.00 
            WHERE card_type = 'AAY'
        `);

        console.log("✅ Entitlements updated successfully.");
        process.exit();
    } catch (err) {
        console.error("❌ Error updating entitlements:", err);
        process.exit(1);
    }
})();
