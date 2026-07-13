const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/groupController');
const { authenticate, requireOnboarding } = require('../middlewares/auth');
const { validate, schemas } = require('../middlewares/validation');

router.post('/', authenticate, requireOnboarding, validate(schemas.createGroup), createGroup);
router.post('/join', authenticate, requireOnboarding, validate(schemas.joinGroup), joinGroup);
router.get('/', authenticate, requireOnboarding, getGroups);
router.get('/:id', authenticate, requireOnboarding, getGroupDetails);
router.put('/:id', authenticate, requireOnboarding, updateGroup);
router.post('/:id/remove-member', authenticate, requireOnboarding, removeMember);
router.post('/:id/leave', authenticate, requireOnboarding, leaveGroup);
router.delete('/:id', authenticate, requireOnboarding, deleteGroup);
router.post('/:id/regenerate-code', authenticate, requireOnboarding, regenerateCode);
router.get('/:id/analytics', authenticate, requireOnboarding, getGroupAnalytics);

module.exports = router;
