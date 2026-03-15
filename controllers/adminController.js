const db = require('../config/db');

// Get Officer Dashboard
exports.getDashboard = async (req, res) => {
    try {
        // Fetch Pending Complaints
        const [complaints] = await db.execute(`
            SELECT c.*, s.shop_name 
            FROM complaints c
            JOIN shops s ON c.shop_id = s.id
            ORDER BY c.created_at DESC
        `);

        // Fetch Ration Card Applications
        const [applications] = await db.execute(`
            SELECT * FROM applications ORDER BY created_at DESC
        `);

        // Fetch Evidence Log
        const [evidence] = await db.execute(`
            SELECT e.*, s.shop_name 
            FROM evidence_locker e
            LEFT JOIN shops s ON e.shop_id = s.id
            ORDER BY e.created_at DESC
        `);

        res.render('officer_dashboard', {
            user: req.session.user,
            complaints: complaints,
            applications: applications,
            evidence: evidence,
            success: req.session.lastSuccess || null,
            error: null
        });
        req.session.lastSuccess = null;

    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// Update Application Status
exports.postUpdateApplication = async (req, res) => {
    const { app_id, status } = req.body;
    try {
        await db.execute('UPDATE applications SET status = ? WHERE id = ?', [status, app_id]);
        req.session.lastSuccess = `Application #${app_id} marked as ${status}`;
        res.redirect('/dashboard/officer');
    } catch (err) {
        console.error(err);
        res.redirect('/dashboard/officer');
    }
};

// Resolve Complaint
exports.postResolveComplaint = async (req, res) => {
    const { complaint_id, status } = req.body;
    try {
        await db.execute('UPDATE complaints SET status = ? WHERE id = ?', [status, complaint_id]);
        req.session.lastSuccess = `Complaint #${complaint_id} status updated to ${status}`;
        res.redirect('/dashboard/officer');
    } catch (err) {
        console.error(err);
        res.redirect('/dashboard/officer');
    }
};
