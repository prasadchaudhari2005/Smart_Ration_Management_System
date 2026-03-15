require('dotenv').config();
const db = require('./config/db');

async function checkShops() {
    try {
        const [shops] = await db.execute('SELECT shop_name, location FROM shops');
        console.table(shops);
        process.exit();
    } catch (err) {
        console.error(err);
    }
}
checkShops();
