const db = require('../config/db');
const bcrypt = require('bcryptjs');

const families = [
    {
        "family_id": "FAM001",
        "family_head": {
            "name": "Prasad Mahesh Chaudhari",
            "aadhaar": "949220562861"
        },
        "mobile_number": "8530760737",
        "address": "Shirpur, Dhule, Maharashtra - 425405",
        "ration_card": {
            "card_number": "RC1001",
            "card_type": "BPL",
            "status": "Active"
        },
        "total_members": 4,
        "members": [
            { "name": "Prasad Mahesh Chaudhari", "aadhaar": "949220562861", "age": 21, "gender": "Male", "relation": "Self", "occupation": "Student" },
            { "name": "Aniket Mahesh Chaudhari", "aadhaar": "438921560234", "age": 19, "gender": "Male", "relation": "Brother", "occupation": "Student" },
            { "name": "Mohini Mahesh Chaudhari", "aadhaar": "562390184752", "age": 45, "gender": "Female", "relation": "Mother", "occupation": "Homemaker" },
            { "name": "Mahesh Ramdas Chaudhari", "aadhaar": "719204856312", "age": 50, "gender": "Male", "relation": "Father", "occupation": "Farmer" }
        ]
    },
    {
        "family_id": "FAM002",
        "family_head": {
            "name": "Rahul Suresh Patil",
            "aadhaar": "845620913487"
        },
        "mobile_number": "8530760737",
        "address": "Nardana, Sindkheda, Dhule, Maharashtra - 425404",
        "ration_card": {
            "card_number": "RC1002",
            "card_type": "AAY",
            "status": "Active"
        },
        "total_members": 5,
        "members": [
            { "name": "Rahul Suresh Patil", "aadhaar": "845620913487", "age": 36, "gender": "Male", "relation": "Self", "occupation": "Laborer" },
            { "name": "Sunita Rahul Patil", "aadhaar": "562019874365", "age": 33, "gender": "Female", "relation": "Wife", "occupation": "Homemaker" },
            { "name": "Amit Rahul Patil", "aadhaar": "901284756321", "age": 11, "gender": "Male", "relation": "Son", "occupation": "Student" },
            { "name": "Neha Rahul Patil", "aadhaar": "674520198734", "age": 8, "gender": "Female", "relation": "Daughter", "occupation": "Student" },
            { "name": "Suresh Patil", "aadhaar": "781294506183", "age": 62, "gender": "Male", "relation": "Father", "occupation": "Retired" }
        ]
    },
    {
        "family_id": "FAM003",
        "family_head": {
            "name": "Pooja Ramesh Shinde",
            "aadhaar": "612903847561"
        },
        "mobile_number": "8530760737",
        "address": "Sakri, Dhule, Maharashtra - 424304",
        "ration_card": {
            "card_number": "RC1003",
            "card_type": "APL", // Note: Need to make sure 'APL' exists in Entitlements or map to PHH/NPHH
            "status": "Active"
        },
        "total_members": 3,
        "members": [
            { "name": "Pooja Ramesh Shinde", "aadhaar": "612903847561", "age": 29, "gender": "Female", "relation": "Self", "occupation": "Tailor" },
            { "name": "Ramesh Shinde", "aadhaar": "478120965341", "age": 56, "gender": "Male", "relation": "Father", "occupation": "Driver" },
            { "name": "Lata Shinde", "aadhaar": "593204781629", "age": 52, "gender": "Female", "relation": "Mother", "occupation": "Homemaker" }
        ]
    }
];

async function seedFamilies() {
    try {
        const conn = await db.getConnection();
        console.log("🔌 Connected to Database");

        // 0. Ensure APL/BPL types exist in entitlements (Map if needed)
        // Check schemas: PHH, AAY, NPHH are there.
        // We will map: BPL -> PHH, APL -> NPHH for system consistency if they don't exist
        const typeMap = { 'BPL': 'PHH', 'APL': 'NPHH', 'AAY': 'AAY' };

        // 1. Clear Old Data (Optional but recommended for clean state)
        // await conn.execute('DELETE FROM family_members');
        // await conn.execute('DELETE FROM ration_cards');
        // await conn.execute('DELETE FROM users WHERE role = "citizen"'); 
        // Commented out to avoid wiping other work if not intended, but strictly these IDs might conflict if we don't handle INSERT IGNORE or REPLACE

        for (const fam of families) {
            console.log(`Processing Family: ${fam.family_head.name}`);

            // A. Create User (Head of Family)
            // Use dummy hash
            const dummyHash = await bcrypt.hash('password123', 10);

            // Check if user exists
            let [uRows] = await conn.execute('SELECT id FROM users WHERE aadhaar_number = ?', [fam.family_head.aadhaar]);
            let userId;

            if (uRows.length > 0) {
                userId = uRows[0].id;
                console.log(`  User exists (ID: ${userId}). Updating details...`);
                await conn.execute('UPDATE users SET name=?, mobile_number=?, role="citizen" WHERE id=?', [fam.family_head.name, fam.mobile_number, userId]);
            } else {
                const [res] = await conn.execute(
                    'INSERT INTO users (name, aadhaar_number, mobile_number, role, password) VALUES (?, ?, ?, "citizen", ?)',
                    [fam.family_head.name, fam.family_head.aadhaar, fam.mobile_number, dummyHash]
                );
                userId = res.insertId;
                console.log(`  Created User ID: ${userId}`);
            }

            // B. Create Ration Card
            const cardType = typeMap[fam.ration_card.card_type] || 'NPHH'; // Fallback

            // Check if card exists
            let [cRows] = await conn.execute('SELECT * FROM ration_cards WHERE card_number = ?', [fam.ration_card.card_number]);

            if (cRows.length === 0) {
                await conn.execute(
                    'INSERT INTO ration_cards (card_number, head_of_family_id, card_type, members_count, assigned_shop_id) VALUES (?, ?, ?, ?, ?)',
                    [fam.ration_card.card_number, userId, cardType, fam.total_members, 1] // Default Shop 1
                );
                console.log(`  Created Card: ${fam.ration_card.card_number}`);
            } else {
                console.log(`  Card ${fam.ration_card.card_number} exists. Skipping.`);
            }

            // C. Add Family Members
            for (const mem of fam.members) {
                // Check if member exists in this card
                const [mRows] = await conn.execute('SELECT id FROM family_members WHERE aadhaar_number = ?', [mem.aadhaar]);

                if (mRows.length === 0) {
                    await conn.execute(
                        'INSERT INTO family_members (ration_card_number, name, aadhaar_number, age, gender, relation, occupation) VALUES (?, ?, ?, ?, ?, ?, ?)',
                        [fam.ration_card.card_number, mem.name, mem.aadhaar, mem.age, mem.gender, mem.relation, mem.occupation]
                    );
                    console.log(`    Added Member: ${mem.name}`);
                } else {
                    console.log(`    Member ${mem.name} already exists.`);
                }
            }
        }

        console.log("✅ Seeding completed successfully.");
        process.exit(0);

    } catch (err) {
        console.error("❌ Error:", err.message);
        process.exit(1);
    }
}

seedFamilies();
