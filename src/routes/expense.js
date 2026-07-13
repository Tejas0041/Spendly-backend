const express = require('express');
const router = express.Router();
const {
  createExpense,
  getExpenses,
  getExpenseAnalytics,
  updateExpense,
  deleteExpense
} = require('../controllers/expenseController');
const { authenticate, requireOnboarding } = require('../middlewares/auth');
const { validate, schemas } = require('../middlewares/validation');

router.post('/', authenticate, requireOnboarding, validate(schemas.createExpense), createExpense);
router.get('/', authenticate, requireOnboarding, getExpenses);
router.get('/analytics', authenticate, requireOnboarding, getExpenseAnalytics);
router.put('/:id', authenticate, requireOnboarding, updateExpense);
router.delete('/:id', authenticate, requireOnboarding, deleteExpense);

module.exports = router;
