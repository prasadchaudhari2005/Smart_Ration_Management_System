require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');
const db = require('./config/db');
const expressLayouts = require('express-ejs-layouts');
const flash = require('connect-flash');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: 'super_secret_ration_key',
    resave: false,
    saveUninitialized: true
}));

// Flash Middleware
app.use(flash());

// Global Variables for Views
app.use((req, res, next) => {
    res.locals.success = req.flash('success');
    res.locals.error = req.flash('error');
    res.locals.user = req.session.user; // Make user available everywhere

    // Language Middleware
    const i18n = require('./utils/i18n');
    if (req.query.lang) {
        req.session.lang = req.query.lang;
    }
    const currentLang = req.session.lang || 'en';
    res.locals.lang = currentLang;
    res.locals.t = (key) => {
        const dict = i18n.getTranslation(currentLang);
        return dict[key] || key;
    };

    // Auto-detect Server LAN IP for Mobile Access
    const os = require('os');
    const interfaces = os.networkInterfaces();
    let serverIP = 'localhost';

    // First pass: look for 192.168.x.x (most common home WiFi)
    let found = false;
    for (let k in interfaces) {
        for (let k2 in interfaces[k]) {
            const address = interfaces[k][k2];
            if (address.family === 'IPv4' && !address.internal && address.address.startsWith('192.168.')) {
                serverIP = address.address;
                found = true;
                break;
            }
        }
        if (found) break;
    }

    // Second pass: if not found, take any non-internal IPv4
    if (!found) {
        for (let k in interfaces) {
            for (let k2 in interfaces[k]) {
                const address = interfaces[k][k2];
                if (address.family === 'IPv4' && !address.internal) {
                    serverIP = address.address;
                    break;
                }
            }
            if (serverIP !== 'localhost') break;
        }
    }

    res.locals.serverIP = serverIP;

    next();
});

// View Engine
app.use(expressLayouts);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Test DB Connection
db.getConnection()
    .then(conn => {
        console.log('✅ Database connected successfully');
        conn.release();
    })
    .catch(err => {
        console.error('❌ Database connection failed:', err);
        console.log('Ensure MySQL is running and creates/seeds the database using schema.sql');
    });

// Routes
const authRoutes = require('./routes/authRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const shopController = require('./controllers/shopController');

app.use('/auth', authRoutes);
app.use('/services', serviceRoutes);

app.get('/', (req, res) => {
    res.render('index', { user: req.session.user });
});

app.get('/about', (req, res) => {
    res.render('about', { user: req.session.user });
});

app.get('/services', (req, res) => {
    res.render('services', { user: req.session.user });
});

const adminController = require('./controllers/adminController');

// Shop Routes (Protected)
app.use('/shop', (req, res, next) => {
    if (!req.session.user || req.session.user.role !== 'shopkeeper') return res.redirect('/login');
    next();
});

app.post('/shop/search', shopController.postSearchBeneficiary);
app.post('/shop/distribute', shopController.postDistribute);

// Officer Routes (Protected)
app.use('/dashboard/officer', (req, res, next) => {
    if (!req.session.user || req.session.user.role !== 'admin') {
        req.flash('error', 'Access Denied. Officers Only.');
        return res.redirect('/login');
    }
    next();
});

app.get('/dashboard/officer', adminController.getDashboard);
app.post('/dashboard/officer/update-app', adminController.postUpdateApplication);
app.post('/dashboard/officer/resolve-complaint', adminController.postResolveComplaint);

app.get('/login', (req, res) => {
    // If already logged in, redirect
    if (req.session.user) {
        if (req.session.user.role === 'citizen') return res.redirect('/dashboard/citizen');
        if (req.session.user.role === 'shopkeeper') return res.redirect('/dashboard/shop');
        if (req.session.user.role === 'admin') return res.redirect('/dashboard/officer');
    }
    res.render('login', { error: null, success: null });
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

// Citizen Dashboard
app.get('/dashboard/citizen', async (req, res) => {
    if (!req.session.user || req.session.user.role !== 'citizen') return res.redirect('/login');

    try {
        const userID = req.session.user.id;

        // 1. Get Ration Card details
        const [cards] = await db.execute('SELECT * FROM ration_cards WHERE head_of_family_id = ?', [userID]);
        if (cards.length === 0) return res.send('No Ration Card Found linked to this Aadhaar.');
        const card = cards[0];

        // 2. Get Shop Details
        const [shops] = await db.execute('SELECT * FROM shops WHERE id = ?', [card.assigned_shop_id]);
        const shop = shops[0];

        // 3. Get Entitlement Rules
        const [rules] = await db.execute('SELECT * FROM entitlements WHERE card_type = ?', [card.card_type]);
        const entitlements = rules[0];

        // 4. Get Current Month Transactions
        // Simple aggregate for this month
        const [trans] = await db.execute(`
            SELECT 
                SUM(rice_issued) as rice_issued, 
                SUM(wheat_issued) as wheat_issued,
                SUM(sugar_issued) as sugar_issued,
                SUM(oil_issued) as oil_issued
            FROM transactions 
            WHERE citizen_id = ? AND MONTH(transaction_date) = MONTH(CURRENT_DATE()) AND YEAR(transaction_date) = YEAR(CURRENT_DATE())
        `, [userID]);



        const transactions = trans[0];

        // 5a. Get Active Appointment
        const [appts] = await db.execute('SELECT * FROM appointments WHERE user_id = ? AND status = "Booked"', [userID]);
        const activeAppointment = appts.length > 0 ? appts[0] : null;

        // 5b. Get Total Donations (To subtract from remaining quota)
        const [donations] = await db.execute(`
            SELECT SUM(rice_donate) as rice_donated, SUM(wheat_donate) as wheat_donated
            FROM donations 
            WHERE user_id = ? AND MONTH(created_at) = MONTH(CURRENT_DATE())
        `, [userID]);
        if (transactions) {
            transactions.donated = donations[0] || { rice_donated: 0, wheat_donated: 0 };
        }

        // 5. Get Recent Transactions (History)
        const [history] = await db.execute(`
            SELECT t.*, s.shop_name 
            FROM transactions t
            JOIN shops s ON t.shop_id = s.id
            WHERE t.citizen_id = ? 
            ORDER BY t.transaction_date DESC 
            LIMIT 5
        `, [userID]);

        // 6. Get My Complaints
        const [complaints] = await db.execute('SELECT * FROM complaints WHERE user_id = ? ORDER BY created_at DESC LIMIT 5', [userID]);

        res.render('citizen_dashboard', {
            user: req.session.user,
            card: card,
            shop: shop,
            entitlements: entitlements,
            transactions: transactions,
            history: history,
            complaints: complaints,
            appointment: activeAppointment
        });

    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Citizen Rate Shop
app.post('/dashboard/citizen/rate-shop', async (req, res) => {
    if (!req.session.user || req.session.user.role !== 'citizen') return res.redirect('/login');
    const { shop_id, rating, comment } = req.body;
    try {
        await db.execute('INSERT INTO shop_ratings (shop_id, user_id, rating, comment) VALUES (?, ?, ?, ?)', [shop_id, req.session.user.id, rating, comment]);
        req.flash('success', 'Thank you for your feedback!');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to submit rating.');
    }
    res.redirect('/dashboard/citizen');
});

// Citizen Book Slot
app.post('/dashboard/citizen/book-slot', async (req, res) => {
    if (!req.session.user || req.session.user.role !== 'citizen') return res.redirect('/login');

    // 1. Get Inputs
    const { slot_date, slot_time } = req.body; // e.g., "2026-01-08", "10:00"
    const userID = req.session.user.id;
    const shopID = req.body.shop_id;

    try {
        // 2. Generate Unique Token
        // Format: Q-{Random 4 Digits} e.g., Q-4821
        const tokenID = 'Q-' + Math.floor(1000 + Math.random() * 9000);

        // 3. Save to DB
        // Combine date and time to DATETIME
        const fullDateTime = `${slot_date} ${slot_time}:00`;

        await db.execute(`
            INSERT INTO appointments (shop_id, user_id, slot_time, token_id, status)
            VALUES (?, ?, ?, ?, 'Booked')
        `, [shopID, userID, fullDateTime, tokenID]);

        // 4. Send SMS
        const smsService = require('./utils/smsService');
        const userMobile = req.session.user.mobile_number;
        const msg = `E-Ration: Your Booking Confirmed! Token: ${tokenID}. Time: ${fullDateTime}. Please show this token at the shop.`;

        await smsService.sendSMS(userMobile, msg);

        req.flash('success', `Slot Booked Successfully! Your Token is ${tokenID}`);

    } catch (err) {
        console.error(err);
        req.flash('error', 'Booking Failed. Please try again.');
    }
    res.redirect('/dashboard/citizen');
});

// Citizen Donate Ration
app.post('/dashboard/citizen/donate', async (req, res) => {
    if (!req.session.user || req.session.user.role !== 'citizen') return res.redirect('/login');
    const { rice_donate, wheat_donate } = req.body;
    try {
        await db.execute('INSERT INTO donations (user_id, rice_donate, wheat_donate) VALUES (?, ?, ?)',
            [req.session.user.id, rice_donate || 0, wheat_donate || 0]);

        const smsService = require('./utils/smsService');
        const userMobile = req.session.user.mobile_number;
        const msg = `Namaste! Thank you for donating ${rice_donate}kg Rice & ${wheat_donate}kg Wheat. Your contribution helps feed the needy. - PM Care`;

        await smsService.sendSMS(userMobile, msg);

        req.flash('success', 'Thank you for your generosity! Donation Certificate & SMS sent.');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Donation failed.');
    }
    res.redirect('/dashboard/citizen');
});

// Digital Card Public View
app.get('/digital-card/:card_no', async (req, res) => {
    const cardNo = req.params.card_no;
    try {
        const [cards] = await db.execute('SELECT * FROM ration_cards WHERE card_number = ?', [cardNo]);
        if (cards.length === 0) return res.status(404).send('Card Not Found');

        const card = cards[0];
        const [users] = await db.execute('SELECT * FROM users WHERE id = ?', [card.head_of_family_id]);
        const user = users[0];

        res.render('digital_card', { layout: false, card, user });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Receipt Download
app.get('/dashboard/receipt/:id', async (req, res) => {
    if (!req.session.user) return res.redirect('/login');

    try {
        const transId = req.params.id;
        const [rows] = await db.execute(`
            SELECT t.*, s.shop_name, s.location as shop_location, s.dealer_name,
                   u.name as citizen_name, u.aadhaar_number, rc.card_type, rc.card_number
            FROM transactions t
            JOIN shops s ON t.shop_id = s.id
            JOIN users u ON t.citizen_id = u.id
            JOIN ration_cards rc ON u.id = rc.head_of_family_id
            WHERE t.id = ? AND t.citizen_id = ?
        `, [transId, req.session.user.id]);

        if (rows.length === 0) return res.status(404).send('Receipt not found or access denied.');

        res.render('receipt', { tx: rows[0], layout: false });

    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// Shop Dashboard
app.get('/dashboard/shop', (req, res, next) => {
    if (!req.session.user || req.session.user.role !== 'shopkeeper') return res.redirect('/login');
    next();
}, shopController.getShopDashboard);

app.get('/dashboard/shop/beneficiaries', (req, res, next) => {
    if (!req.session.user || req.session.user.role !== 'shopkeeper') return res.redirect('/login');
    next();
}, shopController.getBeneficiariesList);

// Start Server
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
