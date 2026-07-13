const express = require('express');
const router = express.Router();
const {
  createCollection,
  getCollections,
  updateCollection,
  deleteCollection
} = require('../controllers/collectionController');
const { authenticate, requireOnboarding } = require('../middlewares/auth');
const { validate, schemas } = require('../middlewares/validation');

router.post('/', authenticate, requireOnboarding, validate(schemas.createCollection), createCollection);
router.get('/', authenticate, requireOnboarding, getCollections);
router.put('/:id', authenticate, requireOnboarding, updateCollection);
router.delete('/:id', authenticate, requireOnboarding, deleteCollection);

module.exports = router;
