require('dotenv').config();
const db = require('./config/db');
const bcrypt = require('bcryptjs');

// ---------------------------------------------------------
// 📝 EDIT THIS SECTION TO ADD A NEW CITIZEN
// ---------------------------------------------------------
const NEW_CITIZEN = {
    name: "Ramesh Patil",           // Name of the Head of Family
    aadhaar: "123456789012",        // 12-digit Aadhaar
    mobile: "9988776655",           // 10-digit Mobile
    card_type: "PHH",               // 'PHH' (Priority) or 'AAY' (Antyodaya)
    members: 4,                     // Number of family members
    shop_id: 3                      // 1, 2, or 3 (The Shop ID)
};
// ---------------------------------------------------------

async function createCitizen() {
    try {
        console.log(`\n🔄 Adding Citizen: ${NEW_CITIZEN.name}...`);

        // 1. Hash Password (Default: date of birth or simple pass)
        const hashedPassword = await bcrypt.hash("password123", 10);

        // 2. Insert into Users Table
        const [userResult] = await db.execute(
            `INSERT INTO users (name, mobile_number, password, aadhaar_number, role, shop_id) 
             VALUES (?, ?, ?, ?, 'citizen', ?)`,
            [NEW_CITIZEN.name, NEW_CITIZEN.mobile, hashedPassword, NEW_CITIZEN.aadhaar, NEW_CITIZEN.shop_id]
        );

        const userId = userResult.insertId;
        console.log(`✅ User Created! ID: ${userId}`);

        // 3. Insert into Ration Cards Table
        await db.execute(
            `INSERT INTO ration_cards (card_number, card_type, head_of_family_id, members_count, assigned_shop_id) 
             VALUES (?, ?, ?, ?, ?)`,
            [`RC${NEW_CITIZEN.aadhaar.slice(-4)}`, NEW_CITIZEN.card_type, userId, NEW_CITIZEN.members, NEW_CITIZEN.shop_id]
        );

        console.log(`✅ Ration Card Created! Checked linked to Shop ID: ${NEW_CITIZEN.shop_id}`);
        console.log(`\n🎉 SUCCESS! You can now search for "${NEW_CITIZEN.name}" in the Shopkeeper Dashboard.`);
        process.exit();

    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            console.error('❌ Error: This Aadhaar or Mobile Number already exists!');
        } else {
            console.error('❌ Error:', err.message);
        }
        process.exit(1);
    }
}

createCitizen();
