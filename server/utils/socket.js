const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Auction = require('../models/Auction');
const logger = require('../utils/logger');

const initSocket = (io) => {
  // Auth middleware for socket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        if (user && user.isActive) {
          socket.user = user;
        }
      }
      next();
    } catch {
      next(); // Allow unauthenticated connections (observers)
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user?._id?.toString() || 'anonymous';
    logger.info('Socket connected', { socketId: socket.id, userId });

    // Join auction room
    socket.on('join:auction', async (auctionId) => {
      socket.join(`auction:${auctionId}`);
      logger.info('User joined auction room', { socketId: socket.id, auctionId });

      // Send current auction state
      const auction = await Auction.findById(auctionId)
        .populate('bids.bidder', 'name')
        .select('currentPrice totalBids bids status endTime');

      if (auction) {
        socket.emit('auction:state', {
          currentPrice: auction.currentPrice,
          totalBids: auction.totalBids,
          recentBids: auction.bids.slice(-5).reverse(),
          status: auction.status,
          endTime: auction.endTime,
        });
      }
    });

    // Leave auction room
    socket.on('leave:auction', (auctionId) => {
      socket.leave(`auction:${auctionId}`);
    });

    // Broadcast bid to room (called from REST handler via io)
    socket.on('disconnect', () => {
      logger.info('Socket disconnected', { socketId: socket.id, userId });
    });
  });

  // Helper: broadcast new bid to auction room
  io.broadcastBid = (auctionId, bidData) => {
    io.to(`auction:${auctionId}`).emit('bid:new', bidData);
  };

  // Helper: broadcast timer updates
  io.broadcastTimer = (auctionId, timeRemaining) => {
    io.to(`auction:${auctionId}`).emit('auction:timer', { timeRemaining });
  };

  logger.info('Socket.io initialized');
  return io;
};

module.exports = { initSocket };
