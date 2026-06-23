const cron = require('node-cron');
const Auction = require('../models/Auction');
const User = require('../models/User');
const logger = require('../utils/logger');

let io; // Socket.io instance

const initScheduler = (socketIO) => {
  io = socketIO;

  // Check every minute for auction status transitions
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();

      // Upcoming -> Live
      const toStart = await Auction.find({
        status: 'upcoming',
        startTime: { $lte: now },
      });

      for (const auction of toStart) {
        auction.status = 'live';
        await auction.save();
        logger.info('Auction started', { auctionId: auction._id, title: auction.title });

        if (io) {
          io.emit('auction:started', {
            auctionId: auction._id,
            title: auction.title,
          });
        }
      }

      // Live -> Ended
      const toEnd = await Auction.find({
        status: 'live',
        endTime: { $lte: now },
      });

      for (const auction of toEnd) {
        auction.status = 'ended';

        if (auction.bids.length > 0) {
          const winningBid = auction.bids[auction.bids.length - 1];
          auction.winner = winningBid.bidder;
          auction.winningBid = winningBid.amount;
          auction.status = 'sold';

          await User.findByIdAndUpdate(winningBid.bidder, {
            $inc: { auctionsWon: 1, totalSpent: winningBid.amount },
          });

          logger.info('Auction sold', {
            auctionId: auction._id,
            winner: winningBid.bidder,
            amount: winningBid.amount,
          });
        } else {
          logger.info('Auction ended with no bids', { auctionId: auction._id });
        }

        await auction.save();

        if (io) {
          io.emit('auction:ended', {
            auctionId: auction._id,
            status: auction.status,
            winner: auction.winner,
            winningBid: auction.winningBid,
          });
        }
      }

      if (toStart.length > 0 || toEnd.length > 0) {
        logger.info('Scheduler ran', { started: toStart.length, ended: toEnd.length });
      }
    } catch (error) {
      logger.error('Scheduler error', { error: error.message });
    }
  });

  logger.info('Auction scheduler initialized');
};

module.exports = { initScheduler };
