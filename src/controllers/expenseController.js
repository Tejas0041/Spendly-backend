const Expense = require('../models/Expense');
const Collection = require('../models/Collection');
const Group = require('../models/Group');
const { successResponse, errorResponse } = require('../utils/response');

const createExpense = async (req, res) => {
  try {
    const { collectionId, amount, title, category, note, date, paymentMode, spentBy } = req.body;
    
    const collection = await Collection.findById(collectionId).populate('group');
    if (!collection) {
      return errorResponse(res, 'Collection not found', 404);
    }
    
    if (collection.owner && collection.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 'Unauthorized', 403);
    }
    
    if (collection.group) {
      const group = await Group.findById(collection.group);
      const isMember = group.members.some(m => m.user.toString() === req.user._id.toString());
      if (!isMember) {
        return errorResponse(res, 'Unauthorized', 403);
      }
    }
    
    const parsedDate = date ? new Date(date) : new Date();
    parsedDate.setUTCHours(0, 0, 0, 0);

    const expense = await Expense.create({
      collectionId,
      amount,
      title,
      category,
      note: note || '',
      date: parsedDate,
      paymentMode: paymentMode || 'Cash',
      addedBy: req.user._id,
      spentBy: spentBy || req.user._id
    });
    
    const populatedExpense = await Expense.findById(expense._id)
      .populate('addedBy', 'name avatar')
      .populate('spentBy', 'name avatar');
    
    return successResponse(res, 'Expense added successfully', { expense: populatedExpense }, 201);
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const getExpenses = async (req, res) => {
  try {
    const { collectionId, page = 1, limit = 50, startDate, endDate, category, minAmount, maxAmount } = req.query;
    
    if (!collectionId) {
      return errorResponse(res, 'collectionId is required', 400);
    }
    
    const collection = await Collection.findById(collectionId);
    if (!collection) {
      return errorResponse(res, 'Collection not found', 404);
    }
    
    if (collection.owner && collection.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 'Unauthorized', 403);
    }
    
    if (collection.group) {
      const group = await Group.findById(collection.group);
      const isMember = group.members.some(m => m.user.toString() === req.user._id.toString());
      if (!isMember) {
        return errorResponse(res, 'Unauthorized', 403);
      }
    }
    
    const query = { collectionId };
    
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    
    if (category) query.category = category;
    
    if (minAmount || maxAmount) {
      query.amount = {};
      if (minAmount) query.amount.$gte = parseFloat(minAmount);
      if (maxAmount) query.amount.$lte = parseFloat(maxAmount);
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [expenses, total] = await Promise.all([
      Expense.find(query)
        .populate('addedBy', 'name avatar')
        .populate('spentBy', 'name avatar')
        .sort('-date')
        .skip(skip)
        .limit(parseInt(limit)),
      Expense.countDocuments(query)
    ]);
    
    return successResponse(res, 'Expenses fetched successfully', {
      expenses,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const getExpenseAnalytics = async (req, res) => {
  try {
    const { collectionId, startDate, endDate } = req.query;
    
    if (!collectionId) {
      return errorResponse(res, 'collectionId is required', 400);
    }
    
    const collection = await Collection.findById(collectionId);
    if (!collection) {
      return errorResponse(res, 'Collection not found', 404);
    }
    
    if (collection.owner && collection.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 'Unauthorized', 403);
    }
    
    if (collection.group) {
      const group = await Group.findById(collection.group);
      const isMember = group.members.some(m => m.user.toString() === req.user._id.toString());
      if (!isMember) {
        return errorResponse(res, 'Unauthorized', 403);
      }
    }
    
    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);
    
    const matchStage = { collectionId: collection._id };
    if (Object.keys(dateFilter).length > 0) {
      matchStage.date = dateFilter;
    }
    
    const [byCategory, totalStats, topExpenses] = await Promise.all([
      Expense.aggregate([
        { $match: matchStage },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } }
      ]),
      
      Expense.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: null,
            totalSpent: { $sum: '$amount' },
            averageExpense: { $avg: '$amount' },
            highestExpense: { $max: '$amount' },
            count: { $sum: 1 }
          }
        }
      ]),
      
      Expense.find(matchStage)
        .sort('-amount')
        .limit(5)
        .populate('addedBy', 'name avatar')
        .populate('spentBy', 'name avatar')
    ]);
    
    const stats = totalStats[0] || { totalSpent: 0, averageExpense: 0, highestExpense: 0, count: 0 };
    
    return successResponse(res, 'Analytics fetched successfully', {
      byCategory,
      summary: stats,
      topExpenses
    });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const { amount, title, category, note, date, paymentMode, spentBy } = req.body;
    
    const expense = await Expense.findById(id).populate('collectionId');
    if (!expense) {
      return errorResponse(res, 'Expense not found', 404);
    }

    const isOwner = expense.addedBy.toString() === req.user._id.toString();

    // Check if user is a group admin for this expense's collection
    let isGroupAdmin = false;
    if (expense.collectionId?.group) {
      const group = await Group.findById(expense.collectionId.group);
      if (group) {
        const member = group.members.find(m => m.user.toString() === req.user._id.toString());
        isGroupAdmin = member?.role === 'Admin';
      }
    }

    if (!isOwner && !isGroupAdmin) {
      return errorResponse(res, 'Only the expense owner or a group admin can edit this expense', 403);
    }
    
    const updates = {};
    if (amount !== undefined) updates.amount = amount;
    if (title) updates.title = title;
    if (category) updates.category = category;
    if (note !== undefined) updates.note = note;
    if (date) {
      const parsedDate = new Date(date);
      parsedDate.setUTCHours(0, 0, 0, 0);
      updates.date = parsedDate;
    }
    if (paymentMode) updates.paymentMode = paymentMode;
    if (spentBy) updates.spentBy = spentBy;
    
    const updatedExpense = await Expense.findByIdAndUpdate(id, updates, { new: true })
      .populate('addedBy', 'name avatar')
      .populate('spentBy', 'name avatar');
    
    return successResponse(res, 'Expense updated successfully', { expense: updatedExpense });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;
    
    const expense = await Expense.findById(id).populate('collectionId');
    if (!expense) {
      return errorResponse(res, 'Expense not found', 404);
    }

    const isOwner = expense.addedBy.toString() === req.user._id.toString();

    // Check if user is a group admin for this expense's collection
    let isGroupAdmin = false;
    if (expense.collectionId?.group) {
      const group = await Group.findById(expense.collectionId.group);
      if (group) {
        const member = group.members.find(m => m.user.toString() === req.user._id.toString());
        isGroupAdmin = member?.role === 'Admin';
      }
    }

    if (!isOwner && !isGroupAdmin) {
      return errorResponse(res, 'Only the expense owner or a group admin can delete this expense', 403);
    }
    
    await Expense.findByIdAndDelete(id);
    
    return successResponse(res, 'Expense deleted successfully');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

module.exports = {
  createExpense,
  getExpenses,
  getExpenseAnalytics,
  updateExpense,
  deleteExpense
};
