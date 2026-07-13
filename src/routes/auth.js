const express = require('express');
const router = express.Router();
const { googleAuth, completeOnboarding } = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');
const { validate, schemas } = require('../middlewares/validation');

router.post('/google', validate(schemas.googleAuth), googleAuth);
router.post('/complete-onboarding', authenticate, validate(schemas.completeProfile), completeOnboarding);

module.exports = router;
