const Collection = require('../models/Collection');
const Group = require('../models/Group');
const Expense = require('../models/Expense');
const { successResponse, errorResponse } = require('../utils/response');

const createCollection = async (req, res) => {
  try {
    const { name, icon, color, budgetLimit, groupId } = req.body;
    
    const collectionData = {
      name,
      icon: icon || '📁',
      color: color || '#6366f1',
      createdBy: req.user._id
    };
    
    if (budgetLimit) collectionData.budgetLimit = budgetLimit;
    
    if (groupId) {
      const group = await Group.findById(groupId);
      if (!group) {
        return errorResponse(res, 'Group not found', 404);
      }
      
      const isMember = group.members.some(m => m.user.toString() === req.user._id.toString());
      if (!isMember) {
        return errorResponse(res, 'You are not a member of this group', 403);
      }
      
      collectionData.group = groupId;
    } else {
      collectionData.owner = req.user._id;
    }
    
    const collection = await Collection.create(collectionData);
    
    return successResponse(res, 'Collection created successfully', { collection }, 201);
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const getCollections = async (req, res) => {
  try {
    const { groupId, startDate, endDate } = req.query;
    
    const query = groupId ? { group: groupId } : { owner: req.user._id };
    
    if (groupId) {
      const group = await Group.findById(groupId);
      if (!group) {
        return errorResponse(res, 'Group not found', 404);
      }
      
      const isMember = group.members.some(m => m.user.toString() === req.user._id.toString());
      if (!isMember) {
        return errorResponse(res, 'You are not a member of this group', 403);
      }
    }
    
    const collections = await Collection.find(query)
      .populate('createdBy', 'name avatar')
      .sort('-createdAt');
    
    const collectionsWithStats = await Promise.all(
      collections.map(async (collection) => {
        const matchStage = { collectionId: collection._id };
        if (startDate || endDate) {
          matchStage.date = {};
          if (startDate) matchStage.date.$gte = new Date(startDate);
          if (endDate) matchStage.date.$lte = new Date(endDate);
        }

        const totalSpent = await Expense.aggregate([
          { $match: matchStage },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        const userMatchStage = {
          collectionId: collection._id,
          $or: [
            { spentBy: req.user._id },
            { spentBy: { $exists: false }, addedBy: req.user._id }
          ]
        };
        if (startDate || endDate) {
          userMatchStage.date = {};
          if (startDate) userMatchStage.date.$gte = new Date(startDate);
          if (endDate) userMatchStage.date.$lte = new Date(endDate);
        }

        const userSpent = await Expense.aggregate([
          { $match: userMatchStage },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        
        const countQuery = { collectionId: collection._id };
        if (startDate || endDate) {
          countQuery.date = {};
          if (startDate) countQuery.date.$gte = new Date(startDate);
          if (endDate) countQuery.date.$lte = new Date(endDate);
        }
        const expenseCount = await Expense.countDocuments(countQuery);
        
        const lastExpenseQuery = { collectionId: collection._id };
        if (startDate || endDate) {
          lastExpenseQuery.date = {};
          if (startDate) lastExpenseQuery.date.$gte = new Date(startDate);
          if (endDate) lastExpenseQuery.date.$lte = new Date(endDate);
        }
        const lastExpense = await Expense.findOne(lastExpenseQuery)
          .sort('-date')
          .select('date');
        
        return {
          ...collection.toObject(),
          totalSpent: totalSpent[0]?.total || 0,
          yourShare: userSpent[0]?.total || 0,
          expenseCount,
          lastUpdated: lastExpense?.date || collection.createdAt
        };
      })
    );
    
    return successResponse(res, 'Collections fetched successfully', { collections: collectionsWithStats });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const updateCollection = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, icon, color, budgetLimit } = req.body;
    
    const collection = await Collection.findById(id);
    if (!collection) {
      return errorResponse(res, 'Collection not found', 404);
    }

    const isCreator = collection.createdBy?.toString() === req.user._id.toString();
    const isOwner = collection.owner?.toString() === req.user._id.toString();

    let isGroupAdmin = false;
    if (collection.group) {
      const group = await Group.findById(collection.group);
      if (group) {
        const member = group.members.find(m => m.user.toString() === req.user._id.toString());
        isGroupAdmin = member?.role === 'Admin';
      }
    }

    if (!isCreator && !isOwner && !isGroupAdmin) {
      return errorResponse(res, 'Only the collection creator or a group admin can edit this collection', 403);
    }
    
    const updates = {};
    if (name) updates.name = name;
    if (icon) updates.icon = icon;
    if (color) updates.color = color;
    if (budgetLimit !== undefined) updates.budgetLimit = budgetLimit;
    
    const updatedCollection = await Collection.findByIdAndUpdate(id, updates, { new: true });
    
    return successResponse(res, 'Collection updated successfully', { collection: updatedCollection });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const deleteCollection = async (req, res) => {
  try {
    const { id } = req.params;
    
    const collection = await Collection.findById(id);
    if (!collection) {
      return errorResponse(res, 'Collection not found', 404);
    }

    const isCreator = collection.createdBy?.toString() === req.user._id.toString();
    const isOwner = collection.owner?.toString() === req.user._id.toString();

    let isGroupAdmin = false;
    if (collection.group) {
      const group = await Group.findById(collection.group);
      if (group) {
        const member = group.members.find(m => m.user.toString() === req.user._id.toString());
        isGroupAdmin = member?.role === 'Admin';
      }
    }

    if (!isCreator && !isOwner && !isGroupAdmin) {
      return errorResponse(res, 'Only the collection creator or a group admin can delete this collection', 403);
    }
    
    await Expense.deleteMany({ collectionId: id });
    await Collection.findByIdAndDelete(id);
    
    return successResponse(res, 'Collection deleted successfully');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

module.exports = {
  createCollection,
  getCollections,
  updateCollection,
  deleteCollection
};
