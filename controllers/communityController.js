const db = require('../config/db');

// Get Community Page (Wall + Status)
exports.getCommunityPage = async (req, res) => {
    try {
        // 1. Get recent posts
        const [posts] = await db.execute(`
            SELECT cp.*, u.name 
            FROM community_posts cp
            JOIN users u ON cp.user_id = u.id
            ORDER BY cp.created_at DESC
            LIMIT 20
        `);

        // 2. Get Shop Status counts (mock aggregation for "Live Status")
        const [statusStats] = await db.execute(`
            SELECT 
                SUM(CASE WHEN status = 'OPEN' THEN 1 ELSE 0 END) as open_count,
                SUM(CASE WHEN status = 'CLOSED' THEN 1 ELSE 0 END) as closed_count
            FROM shop_status_logs
            WHERE DATE(reported_at) = CURRENT_DATE
        `);

        res.render('community', {
            user: req.session.user || null,
            posts: posts,
            stats: statusStats[0],
            success: req.session.lastSuccess || null,
            error: null
        });
        req.session.lastSuccess = null;

    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// Post to Community Wall
exports.postCommunityMessage = async (req, res) => {
    const { content } = req.body;
    if (!req.session.user) return res.redirect('/login');

    try {
        await db.execute('INSERT INTO community_posts (user_id, content) VALUES (?, ?)', [req.session.user.id, content]);
        req.session.lastSuccess = 'Message posted to community wall.';
        res.redirect('/services/community');
    } catch (err) {
        console.error(err);
        res.redirect('/services/community');
    }
};

// Report Shop Status (Open/Closed)
exports.postShopStatus = async (req, res) => {
    const { shop_id, status } = req.body;
    if (!req.session.user) return res.redirect('/login');

    try {
        await db.execute('INSERT INTO shop_status_logs (shop_id, user_id, status) VALUES (?, ?, ?)',
            [shop_id, req.session.user.id, status]);

        req.session.lastSuccess = 'Shop status reported. Thank you for contributing!';
        res.redirect('/services/community');
    } catch (err) {
        console.error(err);
        res.redirect('/services/community');
    }
};
