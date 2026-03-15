const db = require('../config/db');

async function debugAadhaar() {
    try {
        const targetAadhaar = '949220562861';
        const targetName = 'Prasad Mahesh Chaudhari';

        console.log(`Checking owner of Aadhaar: ${targetAadhaar}`);

        const [existing] = await db.execute('SELECT * FROM users WHERE aadhaar_number = ?', [targetAadhaar]);

        if (existing.length > 0) {
            console.log(`⚠️ Aadhaar is already assigned to: ${existing[0].name} (ID: ${existing[0].id})`);

            if (existing[0].name === targetName) {
                console.log('✅ Good news! It is already assigned to the correct person. No update needed.');
            } else {
                console.log('❌ Conflict! It is assigned to someone else.');
            }
        } else {
            console.log('ℹ️ Aadhaar is free to be assigned.');
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        process.exit();
    }
}

debugAadhaar();
