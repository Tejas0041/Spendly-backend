const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  googleId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  dob: {
    type: Date
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other', 'Prefer not to say']
  },
  phone: {
    type: String,
    trim: true
  },
  currency: {
    type: String,
    default: 'USD'
  },
  onboardingComplete: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Cascade delete related data when user is deleted
userSchema.pre('findOneAndDelete', async function(next) {
  try {
    const userId = this.getQuery()._id;
    
    // Delete all collections owned by this user
    const Collection = mongoose.model('Collection');
    await Collection.deleteMany({ owner: userId });
    
    // Delete all expenses owned by this user
    const Expense = mongoose.model('Expense');
    await Expense.deleteMany({ user: userId });
    
    // Remove user from all groups and delete groups where user is owner
    const Group = mongoose.model('Group');
    await Group.deleteMany({ owner: userId });
    await Group.updateMany(
      { members: userId },
      { $pull: { members: userId } }
    );
    
    next();
  } catch (error) {
    next(error);
  }
});

module.exports = mongoose.model('User', userSchema);
