const db = require('../config/db');

async function scanData() {
    try {
        const name = 'Prasad Mahesh Chaudhari';
        console.log(`Scanning for name: '${name}'`);

        // 1. All Users with this name
        const [users] = await db.execute('SELECT id, name, aadhaar_number, role FROM users WHERE name = ?', [name]);
        console.table(users);

        // 2. See who owns the Ration Cards
        console.log('\nRation Cards linked to these users:');
        for (const u of users) {
            const [cards] = await db.execute('SELECT * FROM ration_cards WHERE head_of_family_id = ?', [u.id]);
            if (cards.length > 0) {
                console.log(`✅ User ID ${u.id} HAS a card:`, cards[0]);
            } else {
                console.log(`❌ User ID ${u.id} has NO card.`);
            }
        }

    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

scanData();
