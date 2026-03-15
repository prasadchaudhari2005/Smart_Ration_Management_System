const db = require('../config/db');
const path = require('path');

// Render Complaint Filing Page
exports.getComplaintPage = (req, res) => {
    res.render('complaint_filing', {
        user: req.session.user || null,
        success: req.session.lastSuccess || null,
        error: req.session.lastError || null
    });
    req.session.lastSuccess = null;
    req.session.lastError = null;
};

// Handle Complaint Submission
exports.postComplaint = async (req, res) => {
    const { shop_id, description, is_anonymous } = req.body;
    let userId = null;

    if (!is_anonymous && req.session.user) {
        userId = req.session.user.id;
    }

    try {
        await db.execute(`
            INSERT INTO complaints (user_id, shop_id, description, is_anonymous)
            VALUES (?, ?, ?, ?)
        `, [userId, shop_id, description, is_anonymous ? 1 : 0]);

        req.session.lastSuccess = 'Complaint filed successfully. Ticket ID: #' + Math.floor(Math.random() * 10000);
        res.redirect('/services/complaint');

    } catch (err) {
        console.error(err);
        req.session.lastError = 'Failed to file complaint.';
        res.redirect('/services/complaint');
    }
};

// Handle Evidence Upload (Stub for now)
exports.postEvidence = async (req, res) => {
    // In a real app, this would handle file uploads (multer)
    // For now, we just simulate it
    const { shop_id, description } = req.body;
    const userId = req.session.user ? req.session.user.id : null;

    try {
        await db.execute(`
            INSERT INTO evidence_locker (user_id, shop_id, file_path, description)
            VALUES (?, ?, 'dummy_path.jpg', ?)
        `, [userId, shop_id, description]);

        req.session.lastSuccess = 'Evidence uploaded to secure locker.';
        res.redirect('/services/complaint'); // Redirect back to complaint/evidence page
    } catch (err) {
        console.error(err);
        req.session.lastError = 'Failed to upload evidence.';
        res.redirect('/services/complaint');
    }
};
