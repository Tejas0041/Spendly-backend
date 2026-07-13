const jwt = require('jsonwebtoken');
const { verifyGoogleToken } = require('../config/googleAuth');
const User = require('../models/User');
const { successResponse, errorResponse } = require('../utils/response');

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE
  });
};

const googleAuth = async (req, res) => {
  try {
    const { idToken } = req.body;
    
    const payload = await verifyGoogleToken(idToken);
    const { sub: googleId, email, name, picture } = payload;
    
    let user = await User.findOne({ googleId });
    
    if (!user) {
      user = await User.create({
        googleId,
        email,
        name,
        avatar: picture || '',
        onboardingComplete: false
      });
    }
    
    const token = generateToken(user._id);
    
    return successResponse(res, 'Authentication successful', {
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        onboardingComplete: user.onboardingComplete
      }
    });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

const completeOnboarding = async (req, res) => {
  try {
    const { name, currency, phone } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        name,
        currency,
        phone: phone || '',
        onboardingComplete: true
      },
      { new: true }
    );
    
    return successResponse(res, 'Onboarding completed successfully', {
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        dob: user.dob,
        gender: user.gender,
        currency: user.currency,
        phone: user.phone,
        onboardingComplete: user.onboardingComplete
      }
    });
  } catch (error) {
    return errorResponse(res, error.message, 400);
  }
};

module.exports = { googleAuth, completeOnboarding };
