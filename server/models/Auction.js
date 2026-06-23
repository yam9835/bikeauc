const mongoose = require('mongoose');

const bidSchema = new mongoose.Schema(
  {
    bidder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    bidderName: { type: String },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Bid amount must be positive'],
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    isWinning: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true }
);

const auctionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Auction title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    bike: {
      make: { type: String, required: true },
      model: { type: String, required: true },
      year: { type: Number, required: true, min: 1900, max: new Date().getFullYear() + 1 },
      mileage: { type: Number, min: 0 },
      engineCC: { type: Number },
      color: { type: String },
      condition: {
        type: String,
        enum: ['excellent', 'good', 'fair', 'poor'],
        required: true,
      },
      vin: { type: String },
      registrationNumber: { type: String },
      features: [String],
    },
    images: [
      {
        url: { type: String, required: true },
        alt: { type: String },
        isPrimary: { type: Boolean, default: false },
      },
    ],
    startingPrice: {
      type: Number,
      required: [true, 'Starting price is required'],
      min: [0, 'Starting price must be positive'],
    },
    reservePrice: {
      type: Number,
      min: 0,
    },
    currentPrice: {
      type: Number,
      default: function () {
        return this.startingPrice;
      },
    },
    minimumBidIncrement: {
      type: Number,
      default: 500,
      min: [1, 'Minimum bid increment must be at least 1'],
    },
    bids: [bidSchema],
    totalBids: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['upcoming', 'live', 'ended', 'cancelled', 'sold'],
      default: 'upcoming',
    },
    startTime: {
      type: Date,
      required: [true, 'Auction start time is required'],
    },
    endTime: {
      type: Date,
      required: [true, 'Auction end time is required'],
    },
    winner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    winningBid: {
      type: Number,
      default: null,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      enum: ['sport', 'cruiser', 'adventure', 'naked', 'scooter', 'electric', 'vintage', 'other'],
      default: 'other',
    },
    location: {
      city: String,
      state: String,
      country: { type: String, default: 'India' },
    },
    viewCount: {
      type: Number,
      default: 0,
    },
    watcherCount: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    tags: [String],
    auctionNumber: {
      type: String,
      unique: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance
auctionSchema.index({ status: 1, startTime: 1 });
auctionSchema.index({ status: 1, endTime: 1 });
auctionSchema.index({ seller: 1 });
auctionSchema.index({ 'bike.make': 1, 'bike.model': 1 });
auctionSchema.index({ isFeatured: 1, status: 1 });

// Virtual: time remaining
auctionSchema.virtual('timeRemaining').get(function () {
  if (this.status !== 'live') return 0;
  const remaining = new Date(this.endTime) - new Date();
  return Math.max(0, remaining);
});

// Virtual: highest bidder
auctionSchema.virtual('highestBidder').get(function () {
  if (this.bids.length === 0) return null;
  return this.bids[this.bids.length - 1].bidder;
});

// Auto-generate auction number
auctionSchema.pre('save', async function (next) {
  if (!this.auctionNumber) {
    const count = await mongoose.model('Auction').countDocuments();
    this.auctionNumber = `BA-${String(count + 1001).padStart(5, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Auction', auctionSchema);
