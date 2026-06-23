const User = require('../models/User');
const Auction = require('../models/Auction');
const { asyncHandler } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

// @desc   Dashboard stats
// @route  GET /api/admin/stats
const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers, totalAuctions, liveAuctions, upcomingAuctions,
    endedAuctions, revenueData,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Auction.countDocuments(),
    Auction.countDocuments({ status: 'live' }),
    Auction.countDocuments({ status: 'upcoming' }),
    Auction.countDocuments({ status: { $in: ['ended', 'sold'] } }),
    Auction.aggregate([
      { $match: { status: { $in: ['ended', 'sold'] }, winner: { $ne: null } } },
      { $group: { _id: null, total: { $sum: '$winningBid' }, count: { $sum: 1 } } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      users: totalUsers,
      auctions: { total: totalAuctions, live: liveAuctions, upcoming: upcomingAuctions, ended: endedAuctions },
      revenue: {
        total: revenueData[0]?.total || 0,
        soldAuctions: revenueData[0]?.count || 0,
      },
    },
  });
});

// @desc   Get all users
// @route  GET /api/admin/users
const getUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, role } = req.query;
  const query = {};
  if (role) query.role = role;
  if (search) {
    query.$or = [
      { name: new RegExp(search, 'i') },
      { email: new RegExp(search, 'i') },
    ];
  }

  const users = await User.find(query)
    .sort('-createdAt')
    .skip((page - 1) * limit)
    .limit(Number(limit));

  const total = await User.countDocuments(query);

  res.json({ success: true, data: users, total });
});

// @desc   Toggle user active status
// @route  PUT /api/admin/users/:id/toggle
const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  if (user.role === 'admin') {
    return res.status(400).json({ success: false, message: 'Cannot deactivate admin accounts' });
  }

  user.isActive = !user.isActive;
  await user.save({ validateBeforeSave: false });

  logger.info('User status toggled', { targetUser: user._id, isActive: user.isActive, by: req.user._id });

  res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}`, user });
});

// @desc   Update auction status (admin override)
// @route  PUT /api/admin/auctions/:id/status
const updateAuctionStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['upcoming', 'live', 'ended', 'cancelled', 'sold'];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }

  const auction = await Auction.findById(req.params.id);
  if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });

  const prevStatus = auction.status;
  auction.status = status;

  // If ending with bids, set winner
  if ((status === 'ended' || status === 'sold') && auction.bids.length > 0) {
    const winningBid = auction.bids[auction.bids.length - 1];
    auction.winner = winningBid.bidder;
    auction.winningBid = winningBid.amount;

    // Update winner stats
    await User.findByIdAndUpdate(winningBid.bidder, {
      $inc: { auctionsWon: 1, totalSpent: winningBid.amount },
    });
  }

  await auction.save();

  logger.info('Auction status updated by admin', {
    auctionId: auction._id,
    from: prevStatus,
    to: status,
    adminId: req.user._id,
  });

  res.json({ success: true, message: `Auction status changed to ${status}`, data: auction });
});

// @desc   Feature/unfeature auction
// @route  PUT /api/admin/auctions/:id/feature
const toggleFeature = asyncHandler(async (req, res) => {
  const auction = await Auction.findById(req.params.id);
  if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });

  auction.isFeatured = !auction.isFeatured;
  await auction.save();

  res.json({ success: true, message: `Auction ${auction.isFeatured ? 'featured' : 'unfeatured'}`, data: auction });
});

module.exports = { getDashboardStats, getUsers, toggleUserStatus, updateAuctionStatus, toggleFeature };
