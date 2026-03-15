const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const shopController = require('../controllers/shopController');

router.post('/citizen/otp', authController.postCitizenOtp);
router.post('/citizen/verify', authController.postCitizenVerify);
router.get('/citizen/set-mpin', authController.getSetMpin); // [NEW]
router.post('/citizen/set-mpin', authController.postSetMpin); // [NEW]
router.post('/citizen/mpin-login', authController.postCitizenMpinLogin); // [NEW]
router.get('/citizen/register', authController.getRegisterCitizen); // [NEW]
router.post('/citizen/register/verify', authController.postRegisterCitizenVerify); // [NEW]
router.post('/citizen/register', authController.postRegisterCitizen); // [NEW]

// Shopkeeper Auth
router.get('/shop/register', authController.getRegisterShop); // [NEW]
router.post('/shop/register', authController.postRegisterShop); // [NEW]
router.post('/shop/login', authController.postShopLogin);
router.post('/officer/login', authController.postOfficerLogin);

// Shop Actions (Protected)
router.post('/shop/toggle-status', shopController.postToggleStatus);
router.post('/shop/add-stock', shopController.postAddStock);

module.exports = router;
