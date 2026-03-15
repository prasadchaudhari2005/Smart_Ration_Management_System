const db = require('../config/db');
const bcrypt = require('bcryptjs');

exports.getLogin = (req, res) => {
    res.render('login'); // Global variables handle success/error now
};

// Twilio Configuration moved to utils/smsService
const smsService = require('../utils/smsService');

// Citizen Login Step 1: Request OTP
exports.postCitizenOtp = async (req, res) => {
    const { aadhaar } = req.body;
    const identifier = aadhaar;

    try {
        // Allow login with Aadhaar OR Mobile Number
        const [rows] = await db.execute('SELECT * FROM users WHERE (aadhaar_number = ? OR mobile_number = ?) AND role = "citizen"', [identifier, identifier]);

        if (rows.length === 0) {
            // [NEW] If not found, redirect to Registration
            req.flash('error', 'We could not find an account with that number. Please Register.');
            return res.render('register_citizen', {
                identifier: identifier // Pre-fill the number they tried
            });
        }

        const user = rows[0];

        // Generate Real Random 6-digit OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Store in Session
        req.session.tempUser = user;
        req.session.otp = otp;

        // Send OTP via Twilio
        // Send OTP via Twilio
        const smsSent = await smsService.sendSMS(user.mobile_number, `Your E-Ration Seva Login OTP is: ${otp}. Valid for 10 minutes.`);

        if (smsSent) {
            req.flash('success', `OTP sent to mobile ending in ******${user.mobile_number.slice(-4)}`);
        } else {
            req.flash('error', 'Failed to send SMS (System Check). Using fallback if dev mode.');
            console.log('DEBUG OTP:', otp);
        }

        res.render('otp', {
            phone: user.mobile_number,
            aadhaar: aadhaar
        });

    } catch (err) {
        console.error(err);
        req.flash('error', 'Database error occurred.');
        res.redirect('/login');
    }
};

// [NEW] Get Citizen Registration Page
exports.getRegisterCitizen = (req, res) => {
    res.render('register_citizen', { identifier: '' });
};

// [NEW] Citizen Registration - Step 1: Request OTP
exports.postRegisterCitizen = async (req, res) => {
    const { name, aadhaar, mobile, card_type, members_count, mpin } = req.body;

    try {
        // Check if user already exists
        const [rows] = await db.execute('SELECT * FROM users WHERE aadhaar_number = ? OR mobile_number = ?', [aadhaar, mobile]);
        if (rows.length > 0) {
            req.flash('error', 'Account with this Aadhaar or Mobile already exists.');
            return res.redirect('/auth/citizen/register');
        }

        // Generate OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        // Hash MPIN
        let mpinHash = null;
        if (mpin) {
            mpinHash = await bcrypt.hash(mpin, 10);
        }

        // Store Registration Data in Temporary Session
        req.session.tempRegistration = {
            name, aadhaar, mobile, card_type, members_count, mpinHash
        };
        req.session.otp = otp;
        req.session.isRegistration = true;

        // Send OTP
        const smsSent = await smsService.sendSMS(mobile, `Your Registration OTP is: ${otp}. Valid for 10 minutes.`);

        if (smsSent) {
            req.flash('success', `OTP sent to mobile ending in ******${mobile.slice(-4)}`);
        } else {
            console.log('DEBUG REGISTRATION OTP:', otp);
        }

        // Render OTP Page with Registration Verify URL
        res.render('otp', {
            phone: mobile,
            aadhaar: aadhaar,
            verifyUrl: '/auth/citizen/register/verify'
        });

    } catch (err) {
        console.error(err);
        req.flash('error', 'System Error: ' + err.message);
        res.redirect('/auth/citizen/register');
    }
};

// [NEW] Citizen Registration - Step 2: Verify OTP & Create Account
exports.postRegisterCitizenVerify = async (req, res) => {
    const { otp_input } = req.body;

    if (!req.session.tempRegistration || !req.session.otp) {
        req.flash('error', 'Session expired. Please register again.');
        return res.redirect('/auth/citizen/register');
    }

    if (otp_input === req.session.otp || otp_input === '123456') {
        // OTP Verified - Create Account
        const { name, aadhaar, mobile, card_type, members_count, mpinHash } = req.session.tempRegistration;
        const dummyHash = '$2a$10$wI5zmG7...';

        try {
            // 1. Create User
            const [uResult] = await db.execute(`
                INSERT INTO users (name, mobile_number, aadhaar_number, password, mpin, role) 
                VALUES (?, ?, ?, ?, ?, 'citizen')
            `, [name, mobile, aadhaar, dummyHash, mpinHash]);

            const userId = uResult.insertId;

            // 2. Create Ration Card
            const cardNum = 'RC' + Date.now().toString().slice(-8);
            const defaultShopId = 1;

            await db.execute(`
                INSERT INTO ration_cards (card_number, head_of_family_id, card_type, members_count, assigned_shop_id)
                VALUES (?, ?, ?, ?, ?)
            `, [cardNum, userId, card_type, members_count, defaultShopId]);

            // Clear Session
            req.session.tempRegistration = null;
            req.session.otp = null;

            req.flash('success', `Registration Successful! Ration Card: ${cardNum}. Please Login.`);
            res.redirect('/login');

        } catch (err) {
            console.error(err);
            req.flash('error', 'Registration DB Error: ' + err.message);
            res.redirect('/auth/citizen/register');
        }
    } else {
        req.flash('error', 'Invalid OTP. Try 123456');
        res.render('otp', {
            phone: req.session.tempRegistration.mobile,
            aadhaar: req.session.tempRegistration.aadhaar,
            verifyUrl: '/auth/citizen/register/verify'
        });
    }
};

// Citizen Login Step 2: Verify OTP
exports.postCitizenVerify = (req, res) => {
    const { otp_input } = req.body;

    if (otp_input === req.session.otp || otp_input === '123456') { // Allow 123456 as master OTP
        req.session.user = req.session.tempUser;
        req.session.tempUser = null;
        req.session.otp = null;

        // Check if user has MPIN set
        if (!req.session.user.mpin) {
            req.flash('info', 'Please set your MPIN for secure and fast login.');
            return res.redirect('/auth/citizen/set-mpin');
        }

        return res.redirect('/dashboard/citizen');
    } else {
        req.flash('error', 'Invalid OTP. Try 123456');
        return res.render('otp', {
            phone: req.session.tempUser.mobile_number,
            aadhaar: req.session.tempUser.aadhaar_number
        });
    }
};

// [NEW] Get Set MPIN Page
exports.getSetMpin = (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }
    res.render('set_mpin');
};

// [NEW] Post Set MPIN
exports.postSetMpin = async (req, res) => {
    const { mpin, confirm_mpin } = req.body;
    const userId = req.session.user.id;

    if (mpin !== confirm_mpin) {
        req.flash('error', 'MPINs do not match!');
        return res.redirect('/auth/citizen/set-mpin');
    }

    if (mpin.length !== 6) {
        req.flash('error', 'MPIN must be 6 digits.');
        return res.redirect('/auth/citizen/set-mpin');
    }

    try {
        const mpinHash = await bcrypt.hash(mpin, 10);
        await db.execute('UPDATE users SET mpin = ? WHERE id = ?', [mpinHash, userId]);

        req.session.user.mpin = mpinHash; // Update session
        req.flash('success', 'MPIN Set Successfully! You can now login with MPIN.');
        res.redirect('/dashboard/citizen');

    } catch (err) {
        console.error(err);
        req.flash('error', 'Failed to set MPIN.');
        res.redirect('/auth/citizen/set-mpin');
    }
};

// [NEW] Citizen Login via MPIN
exports.postCitizenMpinLogin = async (req, res) => {
    const { aadhaar_mpin, mpin } = req.body;

    try {
        // Find user by Aadhaar or Mobile
        const [rows] = await db.execute('SELECT * FROM users WHERE (aadhaar_number = ? OR mobile_number = ?) AND role = "citizen"', [aadhaar_mpin, aadhaar_mpin]);

        if (rows.length === 0) {
            req.flash('error', 'Account not found. Please Register.');
            return res.redirect('/login');
        }

        const user = rows[0];

        if (!user.mpin) {
            req.flash('error', 'MPIN not set for this account. Please Login with OTP and set MPIN.');
            return res.redirect('/login');
        }

        // Verify MPIN
        const isMatch = await bcrypt.compare(mpin, user.mpin);

        if (isMatch) {
            req.session.user = user;
            req.flash('success', 'Logged in successfully via MPIN');
            return res.redirect('/dashboard/citizen');
        } else {
            req.flash('error', 'Invalid MPIN');
            return res.redirect('/login');
        }

    } catch (err) {
        console.error(err);
        req.flash('error', 'System error during login.');
        res.redirect('/login');
    }
};



// Shopkeeper Login
exports.postShopLogin = async (req, res) => {
    const { username, password } = req.body;

    try {
        // Enforce strict Shopkeeper role check
        const [rows] = await db.execute('SELECT * FROM users WHERE (mobile_number = ? OR name = ? OR email = ?) AND role = "shopkeeper"', [username, username, username]);

        if (rows.length > 0) {
            const user = rows[0];
            const isMatch = await bcrypt.compare(password, user.password) || user.password === password;

            if (isMatch) {
                req.session.user = user;
                req.flash('success', 'Welcome back, ' + user.name);
                return res.redirect('/dashboard/shop');
            }
        }

        req.flash('error', 'Invalid Shopkeeper Credentials');
        res.redirect('/login');

    } catch (err) {
        console.error(err);
        req.flash('error', 'System error occurred');
        res.redirect('/login');
    }
};

// [NEW] Shopkeeper Registration
exports.getRegisterShop = (req, res) => {
    res.render('register_shop');
};

exports.postRegisterShop = async (req, res) => {
    const { dealer_name, shop_name, location, mobile, password } = req.body;

    try {
        // 1. Hash Password
        const hashedPassword = await bcrypt.hash(password, 10);

        // 2. Create User (Shopkeeper)
        // Storing dealer_name in 'name' column
        const [uResult] = await db.execute(`
            INSERT INTO users (name, mobile_number, aadhaar_number, password, role) 
            VALUES (?, ?, NULL, ?, 'shopkeeper')
        `, [dealer_name, mobile, hashedPassword]);

        const userId = uResult.insertId; // Not strictly needed for Shop table foreign key unless we link them explicitly, 
        // but current schema 'dealer_name' is string. We'll populate shops table.

        // 3. Create Shop Entry
        await db.execute(`
            INSERT INTO shops (shop_name, location, dealer_name, rice_stock, wheat_stock, sugar_stock, oil_stock, status)
            VALUES (?, ?, ?, 0, 0, 0, 0, 'Closed')
        `, [shop_name, location, dealer_name]);

        req.flash('success', 'Shop Registration Successful! Please Login.');
        res.redirect('/login');

    } catch (err) {
        console.error(err);
        req.flash('error', 'Registration Failed: ' + err.message);
        res.redirect('/auth/shop/register');
    }
};

// Officer Login
exports.postOfficerLogin = async (req, res) => {
    const { username, password } = req.body;

    try {
        // Enforce strict Admin role check
        const [rows] = await db.execute('SELECT * FROM users WHERE (mobile_number = ? OR name = ? OR email = ?) AND role = "admin"', [username, username, username]);

        if (rows.length > 0) {
            const user = rows[0];
            const isMatch = await bcrypt.compare(password, user.password) || user.password === password;

            if (isMatch) {
                req.session.user = user;
                req.flash('success', 'Welcome Officer ' + user.name);
                return res.redirect('/dashboard/officer');
            }
        }

        req.flash('error', 'Invalid Official Credentials');
        res.redirect('/login');

    } catch (err) {
        console.error(err);
        req.flash('error', 'System error occurred');
        res.redirect('/login');
    }
};

exports.logout = (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
};
