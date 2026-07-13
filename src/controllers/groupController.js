const Group = require('../models/Group');
const User = require('../models/User');
const Collection = require('../models/Collection');
const Expense = require('../models/Expense');
const { generateUniqueGroupCode } = require('../utils/codeGenerator');
const { successResponse, errorResponse } = require('../utils/response');

const createGroup = async (req, res) => {
  try {
    const { name, description, icon, color } = req.body;
    
    const code = await generateUniqueGroupCode();
    
    const group = await Group.create({
      name,
      description: description || '',
      code,
      icon: icon || '👥',
      color: color || '#6366f1',
      createdBy: req.user._id,
      members: [{
        user: req.user._id,
        role: 'Admin',
        joinedAt: new Date()
      }]
    });
    
    const populatedGroup = await Group.findById(group._id)
      .populate('members.user', 'name avatar email')
      .populate('createdBy', 'name avatar');
    
    return successResponse(res, 'Group created successfully', { group: populatedGroup }, 201);
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const joinGroup = async (req, res) => {
  try {
    const { code } = req.body;
    
    if (!req.user.onboardingComplete) {
      return errorResponse(res, 'Please complete onboarding first', 403);
    }
    
    const group = await Group.findOne({ code });
    if (!group) {
      return errorResponse(res, 'Invalid group code', 404);
    }
    
    const alreadyMember = group.members.some(m => m.user.toString() === req.user._id.toString());
    if (alreadyMember) {
      return errorResponse(res, 'You are already a member of this group', 400);
    }
    
    group.members.push({
      user: req.user._id,
      role: 'Member',
      joinedAt: new Date()
    });
    
    await group.save();
    
    const populatedGroup = await Group.findById(group._id)
      .populate('members.user', 'name avatar email')
      .populate('createdBy', 'name avatar');
    
    return successResponse(res, 'Joined group successfully', { group: populatedGroup });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const getGroups = async (req, res) => {
  try {
    const groups = await Group.find({ 'members.user': req.user._id })
      .populate('members.user', 'name avatar email')
      .populate('createdBy', 'name avatar')
      .sort('-createdAt');
    
    const groupsWithStats = await Promise.all(
      groups.map(async (group) => {
        const collections = await Collection.find({ group: group._id });
        const collectionIds = collections.map(c => c._id);
        
        const totalSpent = await Expense.aggregate([
          { $match: { collectionId: { $in: collectionIds } } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        
        const userExpenses = await Expense.aggregate([
          {
            $match: {
              collectionId: { $in: collectionIds },
              $or: [
                { spentBy: req.user._id },
                { spentBy: { $exists: false }, addedBy: req.user._id }
              ]
            }
          },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        
        return {
          ...group.toObject(),
          totalSpent: totalSpent[0]?.total || 0,
          yourShare: userExpenses[0]?.total || 0
        };
      })
    );
    
    return successResponse(res, 'Groups fetched successfully', { groups: groupsWithStats });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const getGroupDetails = async (req, res) => {
  try {
    const { id } = req.params;
    
    const group = await Group.findById(id)
      .populate('members.user', 'name avatar email')
      .populate('createdBy', 'name avatar');
    
    if (!group) {
      return errorResponse(res, 'Group not found', 404);
    }
    
    const isMember = group.members.some(m => m.user._id.toString() === req.user._id.toString());
    if (!isMember) {
      return errorResponse(res, 'Unauthorized', 403);
    }
    
    return successResponse(res, 'Group details fetched successfully', { group });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const updateGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, icon, color } = req.body;
    
    const group = await Group.findById(id);
    if (!group) {
      return errorResponse(res, 'Group not found', 404);
    }
    
    const member = group.members.find(m => m.user.toString() === req.user._id.toString());
    if (!member || member.role !== 'Admin') {
      return errorResponse(res, 'Only admins can update group', 403);
    }
    
    const updates = {};
    if (name) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (icon) updates.icon = icon;
    if (color) updates.color = color;
    
    const updatedGroup = await Group.findByIdAndUpdate(id, updates, { new: true })
      .populate('members.user', 'name avatar email')
      .populate('createdBy', 'name avatar');
    
    return successResponse(res, 'Group updated successfully', { group: updatedGroup });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const removeMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    
    const group = await Group.findById(id);
    if (!group) {
      return errorResponse(res, 'Group not found', 404);
    }
    
    const requestingMember = group.members.find(m => m.user.toString() === req.user._id.toString());
    if (!requestingMember || requestingMember.role !== 'Admin') {
      return errorResponse(res, 'Only admins can remove members', 403);
    }
    
    if (group.createdBy.toString() === userId) {
      return errorResponse(res, 'Cannot remove group creator', 400);
    }
    
    group.members = group.members.filter(m => m.user.toString() !== userId);
    await group.save();
    
    const populatedGroup = await Group.findById(id)
      .populate('members.user', 'name avatar email')
      .populate('createdBy', 'name avatar');
    
    return successResponse(res, 'Member removed successfully', { group: populatedGroup });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const leaveGroup = async (req, res) => {
  try {
    const { id } = req.params;
    
    const group = await Group.findById(id);
    if (!group) {
      return errorResponse(res, 'Group not found', 404);
    }
    
    if (group.createdBy.toString() === req.user._id.toString()) {
      return errorResponse(res, 'Group creator cannot leave. Transfer ownership or delete the group', 400);
    }
    
    group.members = group.members.filter(m => m.user.toString() !== req.user._id.toString());
    await group.save();
    
    return successResponse(res, 'Left group successfully');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const deleteGroup = async (req, res) => {
  try {
    const { id } = req.params;
    
    const group = await Group.findById(id);
    if (!group) {
      return errorResponse(res, 'Group not found', 404);
    }
    
    const member = group.members.find(m => m.user.toString() === req.user._id.toString());
    if (!member || member.role !== 'Admin') {
      return errorResponse(res, 'Only admins can delete group', 403);
    }
    
    const collections = await Collection.find({ group: id });
    const collectionIds = collections.map(c => c._id);
    
    await Expense.deleteMany({ collectionId: { $in: collectionIds } });
    await Collection.deleteMany({ group: id });
    await Group.findByIdAndDelete(id);
    
    return successResponse(res, 'Group deleted successfully');
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const regenerateCode = async (req, res) => {
  try {
    const { id } = req.params;
    
    const group = await Group.findById(id);
    if (!group) {
      return errorResponse(res, 'Group not found', 404);
    }
    
    const member = group.members.find(m => m.user.toString() === req.user._id.toString());
    if (!member || member.role !== 'Admin') {
      return errorResponse(res, 'Only admins can regenerate code', 403);
    }
    
    const newCode = await generateUniqueGroupCode();
    group.code = newCode;
    await group.save();
    
    return successResponse(res, 'Group code regenerated successfully', { code: newCode });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const getGroupAnalytics = async (req, res) => {
  try {
    const { id } = req.params;

    const group = await Group.findById(id)
      .populate('members.user', 'name avatar email');

    if (!group) return errorResponse(res, 'Group not found', 404);

    const isMember = group.members.some(m => m.user._id.toString() === req.user._id.toString());
    if (!isMember) return errorResponse(res, 'Unauthorized', 403);

    const { collectionId } = req.query;

    let collections = await Collection.find({ group: id });
    if (collectionId) {
      collections = collections.filter(c => c._id.toString() === collectionId);
    }
    const collectionIds = collections.map(c => c._id);

    // Total spend
    const totalAgg = await Expense.aggregate([
      { $match: { collectionId: { $in: collectionIds } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalSpent = totalAgg[0]?.total || 0;

    // Per-member breakdown
    const memberAgg = await Expense.aggregate([
      { $match: { collectionId: { $in: collectionIds } } },
      {
        $group: {
          _id: { $ifNull: ['$spentBy', '$addedBy'] },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    const memberBreakdown = group.members.map(m => {
      const stat = memberAgg.find(a => a._id?.toString() === m.user._id.toString());
      return {
        user: { _id: m.user._id, name: m.user.name, avatar: m.user.avatar },
        role: m.role,
        total: stat?.total || 0,
        count: stat?.count || 0,
        percentage: totalSpent > 0 ? ((stat?.total || 0) / totalSpent * 100) : 0
      };
    });

    // Per-collection breakdown
    const collectionBreakdown = await Promise.all(
      collections.map(async (col) => {
        const colTotal = await Expense.aggregate([
          { $match: { collectionId: col._id } },
          { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
        ]);
        return {
          _id: col._id,
          name: col.name,
          icon: col.icon,
          color: col.color,
          total: colTotal[0]?.total || 0,
          count: colTotal[0]?.count || 0
        };
      })
    );

    // Spend timeline (last 30 days, grouped by day)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const timeline = await Expense.aggregate([
      {
        $match: {
          collectionId: { $in: collectionIds },
          date: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Category breakdown
    const categoryAgg = await Expense.aggregate([
      { $match: { collectionId: { $in: collectionIds } } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } }
    ]);

    return successResponse(res, 'Analytics fetched successfully', {
      totalSpent,
      memberBreakdown,
      collectionBreakdown,
      timeline,
      categoryBreakdown: categoryAgg.map(c => ({
        category: c._id,
        total: c.total,
        count: c.count,
        percentage: totalSpent > 0 ? (c.total / totalSpent * 100) : 0
      }))
    });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

module.exports = {
  createGroup,
  joinGroup,
  getGroups,
  getGroupDetails,
  updateGroup,
  removeMember,
  leaveGroup,
  deleteGroup,
  regenerateCode,
  getGroupAnalytics
};
