require('dotenv').config();
const db = require('./config/db');
const bcrypt = require('bcryptjs');

const FAMILIES = [
    { name: "Vijay Patil", aadhaar: "112233445566", mobile: "9000000001", members: 4, type: "PHH" },
    { name: "Anita Deshmukh", aadhaar: "223344556677", mobile: "9000000002", members: 3, type: "AAY" },
    { name: "Raju Sonawane", aadhaar: "334455667788", mobile: "9000000003", members: 5, type: "PHH" },
    { name: "Meena Koli", aadhaar: "445566778899", mobile: "9000000004", members: 2, type: "PHH" }
];

async function seedFamilies() {
    try {
        console.log('🌱 Seeding 4 Test Families...');
        const hashedPassword = await bcrypt.hash("password123", 10);

        for (const person of FAMILIES) {
            // 1. Create User
            const [user] = await db.execute(
                `INSERT IGNORE INTO users (name, aadhaar_number, mobile_number, role, shop_id, password) 
                 VALUES (?, ?, ?, 'citizen', 1, ?)`,
                [person.name, person.aadhaar, person.mobile, hashedPassword]
            );

            // Get ID (If insert ignored, we need to fetch it to link card)
            const [uRows] = await db.execute('SELECT id FROM users WHERE aadhaar_number = ?', [person.aadhaar]);
            const userId = uRows[0].id;

            // 2. Create Ration Card
            await db.execute(
                `INSERT IGNORE INTO ration_cards (card_number, card_type, head_of_family_id, members_count, assigned_shop_id) 
                 VALUES (?, ?, ?, ?, 1)`,
                [`RC${person.aadhaar.slice(-4)}`, person.type, userId, person.members]
            );

            console.log(`✅ Created: ${person.name} | Aadhaar: ${person.aadhaar} | Members: ${person.members}`);
        }

        console.log('\n🎉 Done! You can now Search for these 4 Aadhaar numbers in Shopkeeper Dashboard.');
        process.exit();

    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

seedFamilies();
