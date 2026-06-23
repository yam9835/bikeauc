require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Auction = require('./models/Auction');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/bikeauc';

const bikeImages = {
  royal_enfield: [
    { url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800', alt: 'Royal Enfield Classic 350', isPrimary: true },
    { url: 'https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=800', alt: 'Royal Enfield side view', isPrimary: false },
  ],
  yamaha: [
    { url: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800', alt: 'Yamaha R15', isPrimary: true },
    { url: 'https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=800', alt: 'Yamaha side view', isPrimary: false },
  ],
  honda: [
    { url: 'https://images.unsplash.com/photo-1590227632180-e2a87e1a9b8b?w=800', alt: 'Honda CB750', isPrimary: true },
  ],
  ktm: [
    { url: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800', alt: 'KTM Duke 390', isPrimary: true },
  ],
  bajaj: [
    { url: 'https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=800', alt: 'Bajaj Pulsar', isPrimary: true },
  ],
};

const now = new Date();

const seed = async () => {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  // Clear existing data
  await User.deleteMany({});
  await Auction.deleteMany({});
  console.log('Cleared existing data');

  // Create admin
  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@bikeauc.com',
    password: 'Admin@123',
    role: 'admin',
    isVerified: true,
  });

  // Create regular users
  const users = await User.create([
    { name: 'Rahul Sharma', email: 'rahul@example.com', password: 'User@1234', phone: '9876543210', bidsPlaced: 12, auctionsWon: 2 },
    { name: 'Priya Patel', email: 'priya@example.com', password: 'User@1234', phone: '9123456789', bidsPlaced: 8, auctionsWon: 1 },
    { name: 'Arjun Kumar', email: 'arjun@example.com', password: 'User@1234', phone: '9988776655', bidsPlaced: 5 },
    { name: 'Sneha Reddy', email: 'sneha@example.com', password: 'User@1234', phone: '9871234560', bidsPlaced: 3 },
  ]);

  console.log(`Created ${users.length + 1} users`);

  // Create auctions
  const auctions = await Auction.create([
    // === LIVE AUCTIONS ===
    {
      title: 'Royal Enfield Classic 350 - Limited Desert Storm Edition',
      description: 'Iconic Royal Enfield Classic 350 in the rare Desert Storm color. Single owner, full service history at authorized RE service center. Original accessories intact. Great condition with minor cosmetic scratches. All documents clear and ready to transfer.',
      bike: { make: 'Royal Enfield', model: 'Classic 350', year: 2021, mileage: 18500, engineCC: 349, color: 'Desert Storm', condition: 'good', vin: 'ME3EK411XA0001234', features: ['Dual channel ABS', 'USB charging', 'Tripper Navigation'] },
      images: bikeImages.royal_enfield,
      startingPrice: 95000, currentPrice: 112000, minimumBidIncrement: 1000,
      status: 'live',
      startTime: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      endTime: new Date(now.getTime() + 3 * 60 * 60 * 1000),
      seller: admin._id, category: 'cruiser',
      location: { city: 'Hyderabad', state: 'Telangana' },
      isFeatured: true,
      bids: [
        { bidder: users[0]._id, bidderName: users[0].name, amount: 100000, isWinning: false, timestamp: new Date(now.getTime() - 90 * 60 * 1000) },
        { bidder: users[1]._id, bidderName: users[1].name, amount: 106000, isWinning: false, timestamp: new Date(now.getTime() - 60 * 60 * 1000) },
        { bidder: users[0]._id, bidderName: users[0].name, amount: 112000, isWinning: true, timestamp: new Date(now.getTime() - 30 * 60 * 1000) },
      ],
      totalBids: 3,
    },
    {
      title: 'Yamaha R15 V4 - Race Blue - Track Ready',
      description: 'Yamaha R15 V4 in stunning Racing Blue. Purchased from showroom in 2022, well maintained. Variable Valve Actuation technology. Perfect for daily commute and weekend track days. Insurance valid till 2025.',
      bike: { make: 'Yamaha', model: 'R15 V4', year: 2022, mileage: 9200, engineCC: 155, color: 'Racing Blue', condition: 'excellent', features: ['VVA Technology', 'Traction Control', 'Quick Shifter', 'Bi-functional LED headlight'] },
      images: bikeImages.yamaha,
      startingPrice: 130000, currentPrice: 148500, minimumBidIncrement: 1500,
      status: 'live',
      startTime: new Date(now.getTime() - 1 * 60 * 60 * 1000),
      endTime: new Date(now.getTime() + 5 * 60 * 60 * 1000),
      seller: admin._id, category: 'sport',
      location: { city: 'Bangalore', state: 'Karnataka' },
      isFeatured: true,
      bids: [
        { bidder: users[1]._id, bidderName: users[1].name, amount: 135000, isWinning: false, timestamp: new Date(now.getTime() - 50 * 60 * 1000) },
        { bidder: users[2]._id, bidderName: users[2].name, amount: 142000, isWinning: false, timestamp: new Date(now.getTime() - 25 * 60 * 1000) },
        { bidder: users[3]._id, bidderName: users[3].name, amount: 148500, isWinning: true, timestamp: new Date(now.getTime() - 10 * 60 * 1000) },
      ],
      totalBids: 3,
    },
    {
      title: 'KTM Duke 390 2023 - Supermoto White',
      description: 'KTM Duke 390 in iconic Supermoto White. Nearly new condition, barely used. Cornering ABS, Supermoto ABS mode, WP suspension. Absolute beast in the naked segment. Minor handlebar scuff from a tip-over, no damage to frame or mechanicals.',
      bike: { make: 'KTM', model: 'Duke 390', year: 2023, mileage: 4100, engineCC: 373, color: 'Supermoto White', condition: 'excellent', features: ['Cornering ABS', 'Supermoto Mode', 'WP Apex Suspension', 'TFT Display', 'Bi-directional Quickshifter'] },
      images: bikeImages.ktm,
      startingPrice: 240000, currentPrice: 261000, minimumBidIncrement: 2000,
      status: 'live',
      startTime: new Date(now.getTime() - 30 * 60 * 1000),
      endTime: new Date(now.getTime() + 8 * 60 * 60 * 1000),
      seller: admin._id, category: 'naked',
      location: { city: 'Pune', state: 'Maharashtra' },
      isFeatured: true,
      bids: [
        { bidder: users[0]._id, bidderName: users[0].name, amount: 250000, isWinning: false, timestamp: new Date(now.getTime() - 20 * 60 * 1000) },
        { bidder: users[2]._id, bidderName: users[2].name, amount: 261000, isWinning: true, timestamp: new Date(now.getTime() - 5 * 60 * 1000) },
      ],
      totalBids: 2,
    },

    // === UPCOMING AUCTIONS ===
    {
      title: 'Honda CB750 Nighthawk - Classic Vintage Cruiser',
      description: 'Rare 2001 Honda CB750 Nighthawk in pristine condition. A true collector\'s item with the legendary inline-four engine. Full restoration done 2 years ago. New tires, battery, and brake pads. A rare find for classic motorcycle enthusiasts.',
      bike: { make: 'Honda', model: 'CB750 Nighthawk', year: 2001, mileage: 32000, engineCC: 745, color: 'Candy Glory Red', condition: 'good', features: ['4-cylinder Engine', 'Shaft Drive', 'Pro-Link Rear Suspension'] },
      images: bikeImages.honda,
      startingPrice: 85000, currentPrice: 85000, minimumBidIncrement: 1000,
      status: 'upcoming',
      startTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
      endTime: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
      seller: admin._id, category: 'vintage',
      location: { city: 'Mumbai', state: 'Maharashtra' },
      isFeatured: false,
      bids: [], totalBids: 0,
    },
    {
      title: 'Bajaj Pulsar NS200 - Fiery Red - Low Mileage',
      description: 'Bajaj Pulsar NS200 in fiery red. Company maintained, all scheduled services done on time. Liquid cooled, fuel injected engine. Perfect bike for city riding and highway touring.',
      bike: { make: 'Bajaj', model: 'Pulsar NS200', year: 2022, mileage: 12800, engineCC: 199, color: 'Fiery Red', condition: 'good', features: ['Liquid Cooled', 'Fuel Injection', 'Anti-lock Braking System', 'KYB suspensions'] },
      images: bikeImages.bajaj,
      startingPrice: 80000, currentPrice: 80000, minimumBidIncrement: 500,
      status: 'upcoming',
      startTime: new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000),
      endTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
      seller: admin._id, category: 'naked',
      location: { city: 'Chennai', state: 'Tamil Nadu' },
      bids: [], totalBids: 0,
    },
    {
      title: 'Royal Enfield Himalayan 2023 - Alpine Snow',
      description: 'Perfect adventure tourer for the mountains. Royal Enfield Himalayan 2023 in Alpine Snow. Fully equipped for touring. GPS mount, crash guards, saddlebag brackets all included.',
      bike: { make: 'Royal Enfield', model: 'Himalayan', year: 2023, mileage: 6500, engineCC: 411, color: 'Alpine Snow', condition: 'excellent', features: ['ABS', 'GPS Mount', 'Tripper Navigation', 'Crash Guards', 'Long-travel Suspension'] },
      images: bikeImages.royal_enfield,
      startingPrice: 175000, currentPrice: 175000, minimumBidIncrement: 2000,
      status: 'upcoming',
      startTime: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
      endTime: new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000),
      seller: admin._id, category: 'adventure',
      location: { city: 'Delhi', state: 'Delhi' },
      isFeatured: true,
      bids: [], totalBids: 0,
    },
    {
      title: 'Yamaha MT-15 V2 - Ice Fluo Cyan',
      description: 'Urban naked streetfighter. Yamaha MT-15 V2 with the signature MT family aggressive design. VVA engine, USD front forks, full LED lighting. Light, nimble and perfect for city riding.',
      bike: { make: 'Yamaha', model: 'MT-15 V2', year: 2023, mileage: 3200, engineCC: 155, color: 'Ice Fluo', condition: 'excellent', features: ['VVA Technology', 'USD Front Forks', 'Dual Channel ABS', 'Full LED'] },
      images: bikeImages.yamaha,
      startingPrice: 145000, currentPrice: 145000, minimumBidIncrement: 1500,
      status: 'upcoming',
      startTime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
      endTime: new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000),
      seller: admin._id, category: 'naked',
      location: { city: 'Hyderabad', state: 'Telangana' },
      bids: [], totalBids: 0,
    },

    // === ENDED/SOLD AUCTIONS ===
    {
      title: 'KTM RC 390 2021 - Championship Orange',
      description: 'Previous owner was a track enthusiast. KTM RC 390 in iconic Championship Orange. Full race kit installed. Bidding has ended.',
      bike: { make: 'KTM', model: 'RC 390', year: 2021, mileage: 22000, engineCC: 373, color: 'Championship Orange', condition: 'good', features: ['Cornering ABS', 'Slipper Clutch', 'Race Exhaust'] },
      images: bikeImages.ktm,
      startingPrice: 200000, currentPrice: 232000,
      minimumBidIncrement: 2000,
      status: 'sold',
      startTime: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
      endTime: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
      seller: admin._id, category: 'sport',
      location: { city: 'Bangalore', state: 'Karnataka' },
      winner: users[0]._id,
      winningBid: 232000,
      bids: [
        { bidder: users[1]._id, bidderName: users[1].name, amount: 210000, isWinning: false, timestamp: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000) },
        { bidder: users[0]._id, bidderName: users[0].name, amount: 220000, isWinning: false, timestamp: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000) },
        { bidder: users[2]._id, bidderName: users[2].name, amount: 228000, isWinning: false, timestamp: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000 + 1 * 60 * 60 * 1000) },
        { bidder: users[0]._id, bidderName: users[0].name, amount: 232000, isWinning: true, timestamp: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000) },
      ],
      totalBids: 4,
    },
    {
      title: 'Honda Activa 6G - Pearl Spartan Red',
      description: 'Honda Activa 6G, well maintained family scooter. All documents complete. Auction ended.',
      bike: { make: 'Honda', model: 'Activa 6G', year: 2020, mileage: 28000, engineCC: 109, color: 'Pearl Spartan Red', condition: 'fair', features: ['LED Headlamp', 'Honda Eco Technology', 'Silent Start'] },
      images: bikeImages.honda,
      startingPrice: 45000, currentPrice: 52000,
      minimumBidIncrement: 500,
      status: 'sold',
      startTime: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
      endTime: new Date(now.getTime() - 9 * 24 * 60 * 60 * 1000),
      seller: admin._id, category: 'scooter',
      location: { city: 'Hyderabad', state: 'Telangana' },
      winner: users[1]._id,
      winningBid: 52000,
      bids: [
        { bidder: users[1]._id, bidderName: users[1].name, amount: 48000, isWinning: false },
        { bidder: users[3]._id, bidderName: users[3].name, amount: 50000, isWinning: false },
        { bidder: users[1]._id, bidderName: users[1].name, amount: 52000, isWinning: true },
      ],
      totalBids: 3,
    },
    {
      title: 'Royal Enfield Thunderbird 500X - Blue Ember',
      description: 'Classic cruiser with ABS. Full touring setup. Auction concluded.',
      bike: { make: 'Royal Enfield', model: 'Thunderbird 500X', year: 2019, mileage: 38000, engineCC: 499, color: 'Blue Ember', condition: 'fair', features: ['ABS', 'Dual Tone Color', 'Larger Fuel Tank'] },
      images: bikeImages.royal_enfield,
      startingPrice: 110000, currentPrice: 118000,
      minimumBidIncrement: 1000,
      status: 'ended',
      startTime: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      endTime: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000),
      seller: admin._id, category: 'cruiser',
      location: { city: 'Kochi', state: 'Kerala' },
      bids: [], totalBids: 0,
    },
  ]);

  console.log(`Created ${auctions.length} auctions`);
  console.log('\n✅ Database seeded successfully!');
  console.log('\n📧 Admin credentials:');
  console.log('   Email: admin@bikeauc.com');
  console.log('   Password: Admin@123');
  console.log('\n📧 User credentials (any of these):');
  console.log('   Email: rahul@example.com | Password: User@1234');
  console.log('   Email: priya@example.com | Password: User@1234');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
