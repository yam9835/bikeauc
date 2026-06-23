const express = require('express');
const router = express.Router();
const { getDashboardStats, getUsers, toggleUserStatus, updateAuctionStatus, toggleFeature } = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect, adminOnly);

router.get('/stats', getDashboardStats);
router.get('/users', getUsers);
router.put('/users/:id/toggle', toggleUserStatus);
router.put('/auctions/:id/status', updateAuctionStatus);
router.put('/auctions/:id/feature', toggleFeature);

module.exports = router;
