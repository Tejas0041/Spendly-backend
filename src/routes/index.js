const express = require('express');
const router = express.Router();

const authRoutes = require('./auth');
const userRoutes = require('./user');
const groupRoutes = require('./group');
const collectionRoutes = require('./collection');
const expenseRoutes = require('./expense');

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/groups', groupRoutes);
router.use('/collections', collectionRoutes);
router.use('/expenses', expenseRoutes);

module.exports = router;
