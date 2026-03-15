require('dotenv').config();
const db = require('./config/db');

async function diagnose() {
    try {
        console.log('🔍 Diagnosing Database...');

        // Check `transactions` table columns
        const [columns] = await db.execute('DESCRIBE transactions');
        const hasDate = columns.some(col => col.Field === 'transaction_date');

        if (hasDate) {
            console.log('✅ Column `transaction_date` exists.');

            // Try the dashboard query
            const [history] = await db.execute(`
                SELECT t.*, s.shop_name 
                FROM transactions t
                JOIN shops s ON t.shop_id = s.id
                ORDER BY t.transaction_date DESC 
                LIMIT 1
            `);
            console.log('✅ Transactions query works. Rows found:', history.length);
        } else {
            console.error('❌ CRITICAL ERROR: `transaction_date` column is MISSING in transactions table.');
            console.log('👉 Solution: Re-run database setup.');
        }

        process.exit(0);
    } catch (err) {
        console.error('❌ Database Error:', err.message);
        process.exit(1);
    }
}

diagnose();
