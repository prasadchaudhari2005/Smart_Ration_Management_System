const db = require('../config/db');

// Render Shop Dashboard with Stock Overview
// Render Shop Dashboard with Stock Overview and Assigned Beneficiaries
exports.getShopDashboard = async (req, res) => {
    try {
        const shopId = req.session.user.shop_id;
        const [shops] = await db.execute('SELECT * FROM shops WHERE id = ?', [shopId]);
        const shop = shops[0];

        // 1. Get Assigned Beneficiaries with Calculation of Remaining Ration
        const [beneficiaries] = await db.execute(`
            SELECT 
                u.id as user_id, u.name, u.aadhaar_number,
                rc.card_type, rc.members_count,
                e.rice_limit, e.wheat_limit, e.sugar_limit, e.oil_limit,
                COALESCE(SUM(t.rice_issued), 0) as rice_taken,
                COALESCE(SUM(t.wheat_issued), 0) as wheat_taken,
                COALESCE(SUM(t.sugar_issued), 0) as sugar_taken,
                COALESCE(SUM(t.oil_issued), 0) as oil_taken
            FROM ration_cards rc
            JOIN users u ON rc.head_of_family_id = u.id
            JOIN entitlements e ON rc.card_type = e.card_type
            LEFT JOIN transactions t ON t.citizen_id = u.id 
                AND MONTH(t.transaction_date) = MONTH(CURRENT_DATE()) 
                AND YEAR(t.transaction_date) = YEAR(CURRENT_DATE())
            WHERE rc.assigned_shop_id = ?
            GROUP BY u.id, u.name, u.aadhaar_number, rc.card_type, rc.members_count, e.rice_limit, e.wheat_limit, e.sugar_limit, e.oil_limit
        `, [shopId]);

        // Calculate Status for each
        const list = beneficiaries.map(b => {
            // Logic for PHH based on members (Simple Demo Logic matching Calculator)
            let rice_entitled = b.card_type === 'PHH' ? b.members_count * 5.0 : b.rice_limit;
            let wheat_entitled = b.card_type === 'PHH' ? b.members_count * 5.0 : b.wheat_limit;

            // Allow manual overrides logic later, but for now strict
            if (b.card_type === 'AAY') { rice_entitled = 35; wheat_entitled = 0; }

            const isFullyServed = (b.rice_taken >= rice_entitled) && (b.wheat_taken >= wheat_entitled);

            return {
                ...b,
                rice_entitled, wheat_entitled,
                status: isFullyServed ? 'Distributed' : 'Pending'
            };
        });

        // Recent Transactions (Last 5)
        const [recentTrans] = await db.execute(`
            SELECT t.*, u.name as citizen_name, u.aadhaar_number 
            FROM transactions t 
            JOIN users u ON t.citizen_id = u.id 
            WHERE t.shop_id = ? 
            ORDER BY t.transaction_date DESC LIMIT 5
        `, [shopId]);

        res.render('shop_dashboard', {
            shop: shop,
            beneficiaries: list,
            foundUser: null,
            transactions: recentTrans,
            error: null,
            success: req.session.lastSuccess || null
        });
        req.session.lastSuccess = null; // Clear flash

    } catch (err) {
        console.error(err);
        res.status(500).send('Database Error: ' + err.message);
    }
};

// Search for a Beneficiary by Aadhaar
exports.postSearchBeneficiary = async (req, res) => {
    const { aadhaar_search } = req.body;
    const shopId = req.session.user.shop_id;

    try {
        // Get Shop Details
        const [shops] = await db.execute('SELECT * FROM shops WHERE id = ?', [shopId]);

        // Helper to get Dashboard Data (Beneficiaries List)
        // Note: For a real app, you might want to refactor this query into a function to avoid duplication.
        // For now, valid empty arrays prevent the crash.
        const [beneficiariesData] = await db.execute(`
            SELECT u.name, u.aadhaar_number, rc.card_type 
            FROM ration_cards rc
            JOIN users u ON rc.head_of_family_id = u.id
            WHERE rc.assigned_shop_id = ?
            LIMIT 10
        `, [shopId]);
        // We use a lighter query for search view context or just pass empty if acceptable. 
        // User error shows it iterates, so array is needed.

        const dashboardContext = {
            shop: shops[0],
            beneficiaries: beneficiariesData.map(b => ({ ...b, status: 'Unknown', rice_entitled: 0, wheat_entitled: 0 })), // Basic shim
            transactions: [],
            foundUser: null, // [FIX] Ensure this is defined
            error: null,
            success: null
        };

        // Find Citizen by Aadhaar OR Name
        const [users] = await db.execute('SELECT * FROM users WHERE (aadhaar_number = ? OR name LIKE ?) AND role = "citizen"', [aadhaar_search, `%${aadhaar_search}%`]);

        if (users.length === 0) {
            return res.render('shop_dashboard', {
                ...dashboardContext,
                error: 'Beneficiary not found with this Name or Aadhaar.'
            });
        }

        const citizen = users[0];

        // Get Ration Card
        const [cards] = await db.execute('SELECT * FROM ration_cards WHERE head_of_family_id = ?', [citizen.id]);
        if (cards.length === 0) {
            return res.render('shop_dashboard', {
                ...dashboardContext,
                error: 'No Ration Card linked to this user.'
            });
        }
        const card = cards[0];

        // Generate Random Family Members (Requested Feature)
        const familyNames = ['Suresh', 'Ramesh', 'Gita', 'Sunita', 'Rahul', 'Priya', 'Amit', 'Neha'];
        const familyMembers = [];
        familyMembers.push({ name: citizen.name, relation: 'Head' });
        for (let i = 1; i < card.members_count; i++) {
            const randomName = familyNames[Math.floor(Math.random() * familyNames.length)];
            const relation = i === 1 ? 'Spouse' : 'Child';
            familyMembers.push({ name: randomName, relation: relation });
        }

        // Get Entitlements
        const [rules] = await db.execute('SELECT * FROM entitlements WHERE card_type = ?', [card.card_type]);
        const entitlements = rules[0];

        // Get Completed Transactions for this month
        const [trans] = await db.execute(`
            SELECT 
                SUM(rice_issued) as rice_issued, 
                SUM(wheat_issued) as wheat_issued,
                SUM(sugar_issued) as sugar_issued,
                SUM(oil_issued) as oil_issued
            FROM transactions 
            WHERE citizen_id = ? AND MONTH(transaction_date) = MONTH(CURRENT_DATE()) AND YEAR(transaction_date) = YEAR(CURRENT_DATE())
        `, [citizen.id]);
        const used = trans[0];

        res.render('shop_dashboard', {
            ...dashboardContext,
            foundUser: { citizen, card, entitlements, used, familyMembers }
        });

    } catch (err) {
        console.error(err);
        res.render('shop_dashboard', {
            shop: {},
            beneficiaries: [],
            transactions: [],
            foundUser: null,
            error: 'Server Error: ' + err.message,
            success: null
        });
    }
};

// Process Ration Distribution
exports.postDistribute = async (req, res) => {
    const { citizen_id, rice_qty, wheat_qty, sugar_qty, oil_qty } = req.body;
    const shopId = req.session.user.shop_id;

    const rice = parseFloat(rice_qty) || 0;
    const wheat = parseFloat(wheat_qty) || 0;
    const sugar = parseFloat(sugar_qty) || 0;
    const oil = parseFloat(oil_qty) || 0;

    if (rice === 0 && wheat === 0 && sugar === 0 && oil === 0) {
        return res.redirect('/dashboard/shop');
    }

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        // 1. Deduct Stock from Shop
        await conn.execute(`
            UPDATE shops 
            SET rice_stock = rice_stock - ?, 
                wheat_stock = wheat_stock - ?, 
                sugar_stock = sugar_stock - ?, 
                oil_stock = oil_stock - ? 
            WHERE id = ?
        `, [rice, wheat, sugar, oil, shopId]);

        // 2. Insert Transaction Log
        await conn.execute(`
            INSERT INTO transactions (citizen_id, shop_id, rice_issued, wheat_issued, sugar_issued, oil_issued) 
            VALUES (?, ?, ?, ?, ?, ?)
        `, [citizen_id, shopId, rice, wheat, sugar, oil]);

        await conn.commit();

        // [New] Send SMS Confirmation
        // [New] Send SMS Confirmation
        try {
            const [users] = await db.execute('SELECT mobile_number, name FROM users WHERE id = ?', [citizen_id]);
            if (users.length > 0) {
                const user = users[0];
                const messageBody = `E-Ration Seva: Dear ${user.name}, you have collected Rice:${rice}kg, Wheat:${wheat}kg, Sugar:${sugar}kg, Oil:${oil}L. Thank you.`;

                // Use centralized Service
                const smsService = require('../utils/smsService');
                await smsService.sendSMS(user.mobile_number, messageBody);
            }
        } catch (smsErr) {
            console.error('⚠️ SMS Sending Error:', smsErr.message);
        }

        req.session.lastSuccess = 'Ration Distributed Successfully! SMS Sent.';
        res.redirect('/dashboard/shop');

    } catch (err) {
        await conn.rollback();
        console.error(err);
        res.status(500).send('Transaction Failed');
    } finally {
        conn.release();
    }
};

// Toggle Shop Status (Open/Closed)
exports.postToggleStatus = async (req, res) => {
    try {
        const shopId = req.session.user.shop_id;
        const [rows] = await db.execute('SELECT status FROM shops WHERE id = ?', [shopId]);

        if (rows.length > 0) {
            const currentStatus = rows[0].status;
            const newStatus = currentStatus === 'Open' ? 'Closed' : 'Open';

            await db.execute('UPDATE shops SET status = ? WHERE id = ?', [newStatus, shopId]);
            req.session.lastSuccess = `Shop is now ${newStatus}`;
        }
    } catch (err) {
        console.error(err);
    }
    res.redirect('/dashboard/shop');
};

// Add Stock (Simulate receiving delivery)
exports.postAddStock = async (req, res) => {
    try {
        const shopId = req.session.user.shop_id;
        const { item, qty, action } = req.body; // action: 'add' or 'set'
        const quantity = parseFloat(qty);

        if (!isNaN(quantity)) {
            let column = '';
            if (item === 'Rice') column = 'rice_stock';
            if (item === 'Wheat') column = 'wheat_stock';
            if (item === 'Sugar') column = 'sugar_stock';
            if (item === 'Oil') column = 'oil_stock';

            if (column) {
                if (action === 'set') {
                    // Manual Correction (Set value directly)
                    await db.execute(`UPDATE shops SET ${column} = ? WHERE id = ?`, [quantity, shopId]);
                    req.session.lastSuccess = `Updated ${item} Stock to ${quantity}`;
                } else {
                    // Default: Add Stock (Arrival)
                    await db.execute(`UPDATE shops SET ${column} = ${column} + ? WHERE id = ?`, [quantity, shopId]);
                    req.session.lastSuccess = `Added ${quantity} units to ${item} Stock`;
                }
            }
        }
    } catch (err) {
        console.error(err);
    }
    res.redirect('/dashboard/shop');
};

// View All Beneficiaries List
exports.getBeneficiariesList = async (req, res) => {
    try {
        const shopId = req.session.user.shop_id;

        // 1. Get Shop Details
        const [shops] = await db.execute('SELECT * FROM shops WHERE id = ?', [shopId]);

        // 2. Get All Beneficiaries assigned to this shop
        const [beneficiaries] = await db.execute(`
            SELECT u.name, u.aadhaar_number, rc.card_number, rc.card_type, rc.members_count
            FROM ration_cards rc
            JOIN users u ON rc.head_of_family_id = u.id
            WHERE rc.assigned_shop_id = ?
            ORDER BY u.name ASC
        `, [shopId]);

        res.render('shop_beneficiaries', {
            shop: shops[0],
            beneficiaries: beneficiaries,
            user: req.session.user
        });

    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error: ' + err.message);
    }
};
