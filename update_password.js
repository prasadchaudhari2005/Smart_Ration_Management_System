require('dotenv').config();
const db = require('./config/db');
const bcrypt = require('bcryptjs');

async function updatePassword() {
    try {
        const password = 'password123';
        const hashedPassword = await bcrypt.hash(password, 12);

        console.log('Hashing password...');

        const [result] = await db.execute('UPDATE users SET password = ? WHERE role = "shopkeeper"', [hashedPassword]);

        console.log(`Updated ${result.affectedRows} shopkeeper(s) with hashed password.`);
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

updatePassword();
