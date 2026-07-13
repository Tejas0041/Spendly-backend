const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, deleteAccount, getUserAnalytics } = require('../controllers/userController');
const { authenticate, requireOnboarding } = require('../middlewares/auth');

router.get('/profile', authenticate, getProfile);
router.get('/analytics', authenticate, requireOnboarding, getUserAnalytics);
router.put('/profile', authenticate, requireOnboarding, updateProfile);
router.delete('/account', authenticate, deleteAccount);

module.exports = router;
