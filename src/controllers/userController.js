const User = require('../models/User');
const Expense = require('../models/Expense');
const Collection = require('../models/Collection');
const { successResponse, errorResponse } = require('../utils/response');

const getProfile = async (req, res) => {
  try {
    return successResponse(res, 'Profile fetched successfully', {
      user: {
        id: req.user._id,
        email: req.user.email,
        name: req.user.name,
        avatar: req.user.avatar,
        dob: req.user.dob,
        gender: req.user.gender,
        currency: req.user.currency,
        phone: req.user.phone,
        onboardingComplete: req.user.onboardingComplete
      }
    });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, dob, gender, currency, phone } = req.body;
    const updates = {};
    
    if (name) updates.name = name;
    if (dob) updates.dob = new Date(dob);
    if (gender) updates.gender = gender;
    if (currency) updates.currency = currency;
    if (phone !== undefined) updates.phone = phone;
    
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    
    return successResponse(res, 'Profile updated successfully', { user });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const deleteAccount = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.user._id);
    return successResponse(res, 'Account deleted successfully');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const getUserAnalytics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const query = {
      $or: [
        { spentBy: req.user._id },
        { spentBy: { $exists: false }, addedBy: req.user._id }
      ]
    };
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const expenses = await Expense.find(query).populate('collectionId');

    let totalSpent = 0;
    let personalSpent = 0;
    let groupSpent = 0;
    const groupBreakdownMap = {};

    for (const exp of expenses) {
      if (!exp.collectionId) continue;
      
      const amt = exp.amount;
      totalSpent += amt;

      const col = exp.collectionId;
      if (col.group) {
        groupSpent += amt;
        
        const key = col._id.toString();
        if (!groupBreakdownMap[key]) {
          groupBreakdownMap[key] = {
            collectionId: col._id,
            name: col.name,
            icon: col.icon,
            color: col.color,
            total: 0
          };
        }
        groupBreakdownMap[key].total += amt;
      } else {
        personalSpent += amt;
      }
    }

    const groupBreakdown = Object.values(groupBreakdownMap).sort((a, b) => b.total - a.total);

    return successResponse(res, 'User analytics fetched successfully', {
      totalSpent,
      personalSpent,
      groupSpent,
      groupBreakdown
    });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

module.exports = { getProfile, updateProfile, deleteAccount, getUserAnalytics };
