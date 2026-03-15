const db = require('../config/db');

// Sample Data derived from User Request
const families = [
    {
        "family_id": "FAM001",
        "family_head": "Prasad Mahesh Chaudhari",
        "mobile": "8530760737",
        "card_no": "RC1001",
        "card_type": "PHH", // Mapping BPL to PHH for existing logic compatibility
        "members_count": 4,
        "income": 85000,
        "aadhaar_last4": "1001",
        "shop_id": 1
    },
    {
        "family_id": "FAM002",
        "family_head": "Rahul Suresh Patil",
        "mobile": "8530760737",
        "card_no": "RC1002",
        "card_type": "AAY",
        "members_count": 5,
        "income": 72000,
        "aadhaar_last4": "1002",
        "shop_id": 1
    },
    {
        "family_id": "FAM003",
        "family_head": "Pooja Ramesh Shinde",
        "mobile": "8530760737",
        "card_no": "RC1003",
        "card_type": "APL", // Note: our seed currently only has PHH/AAY/NPHH logic, mapping APL to NPHH (Non-Priority, 2kg limit) or PHH depending on system
        "members_count": 3,
        "income": 135000,
        "aadhaar_last4": "1003",
        "shop_id": 2
    },
    {
        "family_id": "FAM004",
        "family_head": "Vikas Arun More",
        "mobile": "8530760737",
        "card_no": "RC1004",
        "card_type": "PHH", // BPL -> PHH
        "members_count": 4,
        "income": 90000,
        "aadhaar_last4": "1004",
        "shop_id": 2
    },
    {
        "family_id": "FAM005",
        "family_head": "Sneha Deepak Pawar",
        "mobile": "8530760737",
        "card_no": "RC1005",
        "card_type": "NPHH", // APL -> NPHH
        "members_count": 2,
        "income": 220000,
        "aadhaar_last4": "1005",
        "shop_id": 3
    },
    {
        "family_id": "FAM006",
        "family_head": "Ramesh Babulal Chaure",
        "mobile": "8530760737",
        "card_no": "RC1006",
        "card_type": "AAY",
        "members_count": 6,
        "income": 65000,
        "aadhaar_last4": "1006",
        "shop_id": 3
    },
    {
        "family_id": "FAM007",
        "family_head": "Amit Nitin Deshmukh",
        "mobile": "8530760737",
        "card_no": "RC1007",
        "card_type": "NPHH", // APL
        "members_count": 3,
        "income": 180000,
        "aadhaar_last4": "1007",
        "shop_id": 1
    },
    {
        "family_id": "FAM008",
        "family_head": "Ganesh Tulshiram Mali",
        "mobile": "8530760737",
        "card_no": "RC1008",
        "card_type": "PHH", // BPL
        "members_count": 4,
        "income": 88000,
        "aadhaar_last4": "1008",
        "shop_id": 2
    },
    {
        "family_id": "FAM009",
        "family_head": "Kiran Ashok Wagh",
        "mobile": "8530760737",
        "card_no": "RC1009",
        "card_type": "NPHH", // APL
        "members_count": 2,
        "income": 260000,
        "aadhaar_last4": "1009",
        "shop_id": 3
    },
    {
        "family_id": "FAM010",
        "family_head": "Sanjay Dattatray Sonawane",
        "mobile": "8530760737",
        "card_no": "RC1010",
        "card_type": "AAY",
        "members_count": 5,
        "income": 60000,
        "aadhaar_last4": "1010",
        "shop_id": 1
    }
];

async function seedFamilies() {
    try {
        const conn = await db.getConnection();
        console.log("🔌 Connected to Database");

        // 1. Clear existing citizens (optional or keep adding?) 
        // Better to avoid duplicates if re-run. Deleting transactions first due to FK.
        console.log("🧹 Clearing old citizen data...");
        await conn.execute('DELETE FROM transactions');
        await conn.execute('DELETE FROM ration_cards');
        await conn.execute('DELETE FROM users WHERE role="citizen"');

        console.log("🌱 Seeding 10 new families...");

        for (const fam of families) {
            // Create dummy Aadhaar: 12 digits ending with custom last 4
            const aadhaar = "99999999" + fam.aadhaar_last4;

            // Insert User
            const [uRes] = await conn.execute(`
                INSERT INTO users (name, mobile_number, aadhaar_number, role, password) 
                VALUES (?, ?, ?, 'citizen', ?)
            `, [fam.family_head, fam.mobile, aadhaar, '$2a$10$dummyHashPlaceholder']);

            const userId = uRes.insertId;

            // Insert Ration Card
            // Only 'PHH', 'AAY', 'NPHH' are valid in our entitlements table.
            // Map BPL->PHH, APL->NPHH is a reasonable assumption for this system.
            // Need to ensure NPHH exists in entitlements:
            // ('NPHH', 2.00, 2.00, 0.00, 0.00); (It was in schema.sql)

            let dbCardType = 'PHH';
            if (fam.card_type === 'AAY') dbCardType = 'AAY';
            if (fam.card_type === 'NPHH' || fam.card_type === 'APL') dbCardType = 'NPHH';
            if (fam.card_type === 'BPL') dbCardType = 'PHH';

            await conn.execute(`
                INSERT INTO ration_cards (card_number, head_of_family_id, card_type, members_count, assigned_shop_id)
                VALUES (?, ?, ?, ?, ?)
            `, [fam.card_no, userId, dbCardType, fam.members_count, fam.shop_id]);

            console.log(`✅ Added Family: ${fam.family_head} (${fam.card_type})`);
        }

        console.log("🎉 All 10 families seeded successfully!");
        process.exit(0);

    } catch (err) {
        console.error("❌ Error:", err);
        process.exit(1);
    }
}

seedFamilies();
