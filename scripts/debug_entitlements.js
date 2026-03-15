const db = require('../config/db');

async function checkEntitlements() {
    try {
        const aadhaar = '949220562861';
        console.log(`Checking data for Aadhaar: ${aadhaar}`);

        // Get User & Card
        const [users] = await db.execute('SELECT * FROM users WHERE aadhaar_number = ?', [aadhaar]);
        if (users.length === 0) { console.log('User not found'); return; }
        const user = users[0];
        console.log(`User: ${user.name}`);

        const [cards] = await db.execute('SELECT * FROM ration_cards WHERE head_of_family_id = ?', [user.id]);
        if (cards.length === 0) { console.log('Card not found'); return; }
        const card = cards[0];
        console.log(`Card Type: '${card.card_type}'`);

        // Check Entitlements
        const [allEntitlements] = await db.execute('SELECT * FROM entitlements');
        console.log('\nAvailable Entitlements in DB:');
        console.table(allEntitlements);

        const [specific] = await db.execute('SELECT * FROM entitlements WHERE card_type = ?', [card.card_type]);
        if (specific.length === 0) {
            console.error(`\n❌ CRITICAL: No entitlement rule found for card type '${card.card_type}'! This will cause a crash.`);
        } else {
            console.log(`\n✅ Entitlement found for '${card.card_type}'.`);
        }

    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

checkEntitlements();
