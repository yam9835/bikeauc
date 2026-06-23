const Auction = require('../models/Auction');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

// @desc   Get all auctions (with filters)
// @route  GET /api/auctions
const getAuctions = asyncHandler(async (req, res) => {
  const {
    status, category, page = 1, limit = 12,
    sort = '-createdAt', search, minPrice, maxPrice, make,
  } = req.query;

  const query = {};
  if (status) query.status = status;
  if (category) query.category = category;
  if (make) query['bike.make'] = new RegExp(make, 'i');
  if (minPrice || maxPrice) {
    query.currentPrice = {};
    if (minPrice) query.currentPrice.$gte = Number(minPrice);
    if (maxPrice) query.currentPrice.$lte = Number(maxPrice);
  }
  if (search) {
    query.$or = [
      { title: new RegExp(search, 'i') },
      { 'bike.make': new RegExp(search, 'i') },
      { 'bike.model': new RegExp(search, 'i') },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const total = await Auction.countDocuments(query);

  const auctions = await Auction.find(query)
    .populate('seller', 'name')
    .populate('winner', 'name')
    .sort(sort)
    .skip(skip)
    .limit(Number(limit))
    .lean();

  res.json({
    success: true,
    data: auctions,
    pagination: {
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      limit: Number(limit),
    },
  });
});

// @desc   Get single auction
// @route  GET /api/auctions/:id
const getAuction = asyncHandler(async (req, res) => {
  const auction = await Auction.findById(req.params.id)
    .populate('seller', 'name email')
    .populate('winner', 'name')
    .populate('bids.bidder', 'name');

  if (!auction) {
    return res.status(404).json({ success: false, message: 'Auction not found' });
  }

  // Increment view count
  await Auction.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } });

  res.json({ success: true, data: auction });
});

// @desc   Create auction
// @route  POST /api/auctions
const createAuction = asyncHandler(async (req, res) => {
  req.body.seller = req.user._id;

  // Validate times
  const startTime = new Date(req.body.startTime);
  const endTime = new Date(req.body.endTime);

  if (endTime <= startTime) {
    return res.status(400).json({ success: false, message: 'End time must be after start time' });
  }

  const auction = await Auction.create(req.body);
  logger.info('Auction created', { auctionId: auction._id, seller: req.user._id });

  res.status(201).json({ success: true, message: 'Auction created successfully', data: auction });
});

// @desc   Update auction
// @route  PUT /api/auctions/:id
const updateAuction = asyncHandler(async (req, res) => {
  let auction = await Auction.findById(req.params.id);
  if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });

  if (auction.seller.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized to update this auction' });
  }

  if (auction.status === 'live' && req.user.role !== 'admin') {
    return res.status(400).json({ success: false, message: 'Cannot edit a live auction' });
  }

  auction = await Auction.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  logger.info('Auction updated', { auctionId: auction._id, updatedBy: req.user._id });
  res.json({ success: true, message: 'Auction updated', data: auction });
});

// @desc   Delete auction
// @route  DELETE /api/auctions/:id
const deleteAuction = asyncHandler(async (req, res) => {
  const auction = await Auction.findById(req.params.id);
  if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });

  if (auction.status === 'live') {
    return res.status(400).json({ success: false, message: 'Cannot delete a live auction' });
  }

  await auction.deleteOne();
  logger.info('Auction deleted', { auctionId: req.params.id, deletedBy: req.user._id });
  res.json({ success: true, message: 'Auction deleted' });
});

// @desc   Place a bid
// @route  POST /api/auctions/:id/bid
const placeBid = asyncHandler(async (req, res) => {
  const auction = await Auction.findById(req.params.id);
  if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });

  if (auction.status !== 'live') {
    return res.status(400).json({ success: false, message: 'Auction is not live' });
  }

  if (new Date() > auction.endTime) {
    return res.status(400).json({ success: false, message: 'Auction has ended' });
  }

  if (auction.seller.toString() === req.user._id.toString()) {
    return res.status(400).json({ success: false, message: 'Sellers cannot bid on their own auction' });
  }

  const { amount } = req.body;
  const minRequired = auction.currentPrice + auction.minimumBidIncrement;

  if (amount < minRequired) {
    return res.status(400).json({
      success: false,
      message: `Bid must be at least ₹${minRequired.toLocaleString('en-IN')}`,
    });
  }

  // Mark previous bids as not winning
  auction.bids.forEach((bid) => (bid.isWinning = false));

  // Add new bid
  auction.bids.push({
    bidder: req.user._id,
    bidderName: req.user.name,
    amount,
    isWinning: true,
    timestamp: new Date(),
  });

  auction.currentPrice = amount;
  auction.totalBids += 1;
  await auction.save();

  // Update user stats
  await User.findByIdAndUpdate(req.user._id, { $inc: { bidsPlaced: 1 } });

  logger.info('Bid placed', {
    auctionId: auction._id,
    bidderId: req.user._id,
    amount,
  });

  const populatedAuction = await Auction.findById(auction._id)
    .populate('bids.bidder', 'name')
    .select('bids currentPrice totalBids');

  res.json({
    success: true,
    message: 'Bid placed successfully',
    data: {
      currentPrice: auction.currentPrice,
      totalBids: auction.totalBids,
      latestBid: auction.bids[auction.bids.length - 1],
    },
  });
});

// @desc   Toggle watchlist
// @route  POST /api/auctions/:id/watch
const toggleWatch = asyncHandler(async (req, res) => {
  const auction = await Auction.findById(req.params.id);
  if (!auction) return res.status(404).json({ success: false, message: 'Auction not found' });

  const user = await User.findById(req.user._id);
  const isWatching = user.watchlist.includes(auction._id);

  if (isWatching) {
    user.watchlist.pull(auction._id);
    await Auction.findByIdAndUpdate(req.params.id, { $inc: { watcherCount: -1 } });
  } else {
    user.watchlist.push(auction._id);
    await Auction.findByIdAndUpdate(req.params.id, { $inc: { watcherCount: 1 } });
  }

  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    watching: !isWatching,
    message: isWatching ? 'Removed from watchlist' : 'Added to watchlist',
  });
});

// @desc   Get featured / stats for homepage
// @route  GET /api/auctions/stats
const getStats = asyncHandler(async (req, res) => {
  const [liveCount, upcomingCount, endedCount, totalBids] = await Promise.all([
    Auction.countDocuments({ status: 'live' }),
    Auction.countDocuments({ status: 'upcoming' }),
    Auction.countDocuments({ status: { $in: ['ended', 'sold'] } }),
    Auction.aggregate([{ $group: { _id: null, total: { $sum: '$totalBids' } } }]),
  ]);

  res.json({
    success: true,
    data: {
      liveAuctions: liveCount,
      upcomingAuctions: upcomingCount,
      completedAuctions: endedCount,
      totalBids: totalBids[0]?.total || 0,
    },
  });
});

module.exports = { getAuctions, getAuction, createAuction, updateAuction, deleteAuction, placeBid, toggleWatch, getStats };
