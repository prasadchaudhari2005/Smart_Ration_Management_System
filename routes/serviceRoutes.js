const express = require('express');
const router = express.Router();
const complaintController = require('../controllers/complaintController');
const communityController = require('../controllers/communityController');
const serviceController = require('../controllers/serviceController');
const db = require('../config/db');

// --- Complaint System ---
router.get('/complaint', complaintController.getComplaintPage);
router.post('/complaint', complaintController.postComplaint);
router.post('/evidence', complaintController.postEvidence);

// --- Community System ---
router.get('/community', communityController.getCommunityPage);
router.post('/community/post', communityController.postCommunityMessage);
router.post('/community/status', communityController.postShopStatus);

const multer = require('multer');
const path = require('path');

// Configure Multer Storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname)) // Append extension
    }
});

const upload = multer({ storage: storage });

// --- Core Services (Restored) ---
router.get('/apply', serviceController.getApplyCard);
router.post('/apply', upload.single('income_certificate'), serviceController.postApplyCard);

router.get('/shops', serviceController.getLocateShops);

router.get('/calculator', serviceController.getCalculator);
router.get('/tracking', serviceController.getTracking);
router.get('/status', serviceController.getStatus);
router.post('/status', serviceController.postStatus);

// Help Bot (Future)
router.get('/help', (req, res) => {
    res.render('community', { user: req.session.user, posts: [], stats: { open_count: 0, closed_count: 0 }, success: "Coming Soon", error: null });
});

module.exports = router;
