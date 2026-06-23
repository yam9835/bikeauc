const express = require('express');
const router = express.Router();
const {
  getAuctions, getAuction, createAuction, updateAuction,
  deleteAuction, placeBid, toggleWatch, getStats,
} = require('../controllers/auctionController');
const { protect, adminOnly, optionalAuth } = require('../middleware/auth');

router.get('/stats', getStats);
router.get('/', optionalAuth, getAuctions);
router.get('/:id', optionalAuth, getAuction);
router.post('/', protect, adminOnly, createAuction);
router.put('/:id', protect, updateAuction);
router.delete('/:id', protect, deleteAuction);
router.post('/:id/bid', protect, placeBid);
router.post('/:id/watch', protect, toggleWatch);

module.exports = router;
