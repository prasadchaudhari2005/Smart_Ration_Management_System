const db = require('../config/db');

async function fixDuplicates() {
    try {
        const correctAadhaar = '949220562861';
        const name = 'Prasad Mahesh Chaudhari';

        console.log(`Fixing duplicates for ${name}...`);

        // 1. Find the User WITH the Card (The Real Account)
        // We know from scan that ID 17 has the card. But let's find it dynamically to be safe.
        const [users] = await db.execute('SELECT * FROM users WHERE name = ?', [name]);

        let realUser = null;
        let duplicateUser = null;

        for (const u of users) {
            const [cards] = await db.execute('SELECT * FROM ration_cards WHERE head_of_family_id = ?', [u.id]);
            if (cards.length > 0) {
                realUser = u;
                console.log(`✅ Identified Logic Account: ID ${u.id} (Has Card RC${cards[0].card_number})`);
            } else {
                duplicateUser = u;
                console.log(`❌ Identified Duplicate/Ghost: ID ${u.id} (No Card)`);
            }
        }

        if (!realUser) {
            console.error('CRITICAL: Could not find any user with a card!');
            process.exit(1);
        }

        // 2. If Duplicate exists, Delete it (to free up the Aadhaar number)
        if (duplicateUser) {
            console.log(`Deleting duplicate user ID ${duplicateUser.id}...`);
            await db.execute('DELETE FROM users WHERE id = ?', [duplicateUser.id]);
            console.log('Duplicate deleted.');
        }

        // 3. Update Real User to the Correct Aadhaar
        console.log(`Updating Real User (ID ${realUser.id}) to Aadhaar ${correctAadhaar}...`);
        await db.execute('UPDATE users SET aadhaar_number = ? WHERE id = ?', [correctAadhaar, realUser.id]);

        console.log('✅ Fix Complete! The real account now has the correct Aadhaar.');

    } catch (err) {
        console.error('Error:', err);
    } finally {
        process.exit();
    }
}

fixDuplicates();
