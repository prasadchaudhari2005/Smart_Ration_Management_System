const db = require('./config/db');

(async () => {
    try {
        console.log("🧹 Clearing System Activity Data...");

        // 1. Clear Transactions (Resets "Taken" count)
        await db.execute('DELETE FROM transactions');
        console.log("✅ Transactions cleared.");

        // 2. Clear Donations
        await db.execute('DELETE FROM donations');
        console.log("✅ Donations cleared.");

        // 3. Clear Appointments
        await db.execute('DELETE FROM appointments');
        console.log("✅ Appointments cleared.");

        // 4. Clear Complaints & Ratings (Optional, but good for "clear all")
        await db.execute('DELETE FROM complaints');
        await db.execute('DELETE FROM shop_ratings');
        console.log("✅ Complaints & Ratings cleared.");

        console.log("✨ All entries have been cleared successfully.");
        process.exit();
    } catch (err) {
        console.error("❌ Error clearing data:", err);
        process.exit(1);
    }
})();
