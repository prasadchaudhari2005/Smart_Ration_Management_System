const db = require('../config/db');

// 1. Ration Card Application
exports.getApplyCard = (req, res) => {
    res.render('services/apply_card', { user: req.session.user });
};

exports.postApplyCard = async (req, res) => {
    const { head_name, mobile, address, income, card_type } = req.body;
    // Handle file upload if utilizing multer (Simulated for now, storing dummy path or filename if available)
    const income_certificate = req.file ? 'uploads/' + req.file.filename : 'dummy_cert.pdf';

    try {
        const [result] = await db.execute(`
            INSERT INTO applications (applicant_name, mobile_number, address, annual_income, card_type, income_certificate_path)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [head_name, mobile, address, income, card_type, income_certificate]);

        req.flash('success', 'Application Submitted Successfully! Application ID: ' + result.insertId);

    } catch (err) {
        console.error(err);
        req.flash('error', 'Submission Failed: ' + err.message);
    }

    res.redirect('/services/apply');
};

// 2. Locate Shops (Real DB)
exports.getLocateShops = async (req, res) => {
    try {
        const [shops] = await db.execute('SELECT * FROM shops');
        res.render('services/locate_shops', { user: req.session.user, shops: shops });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// 3. Complaint
exports.getComplaint = (req, res) => {
    res.render('services/complaint', { user: req.session.user });
};

exports.postComplaint = (req, res) => {
    req.flash('success', 'Complaint Registered. Ticket #GR-' + Math.floor(Math.random() * 1000));
    res.redirect('/services/complaint');
};

// 4. Calculator
exports.getCalculator = (req, res) => {
    res.render('services/calculator', { user: req.session.user });
};

// 5. Supply Tracking
exports.getTracking = (req, res) => {
    res.render('services/tracking', { user: req.session.user });
};

// 6. Status Check
exports.getStatus = (req, res) => {
    res.render('services/status', { user: req.session.user, result: null });
};

exports.postStatus = async (req, res) => {
    const { type, ref_id } = req.body;
    let result = { found: false, type: type, data: null };

    try {
        if (type === 'application') {
            // Search by ID or Mobile
            const [rows] = await db.execute('SELECT * FROM applications WHERE id = ? OR mobile_number = ?', [ref_id, ref_id]);
            if (rows.length > 0) {
                result.found = true;
                result.data = rows[0];
            }
        } else if (type === 'complaint') {
            const [rows] = await db.execute('SELECT * FROM complaints WHERE id = ?', [ref_id]);
            if (rows.length > 0) {
                result.found = true;
                result.data = rows[0];
            }
        }
    } catch (err) {
        console.error(err);
    }

    res.render('services/status', { user: req.session.user, result: result });
};
