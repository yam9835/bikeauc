const request = require('supertest');
const mongoose = require('mongoose');

// Mock env before requiring app
process.env.MONGODB_URI = 'mongodb://localhost:27017/bikeauc_test';
process.env.JWT_SECRET = 'test_secret_key_for_testing_only_32chars';
process.env.NODE_ENV = 'test';

const { app } = require('../index');
const User = require('../models/User');
const Auction = require('../models/Auction');

let adminToken, userToken, adminUser, regularUser, auctionId;

beforeAll(async () => {
  // Wait for DB connection
  await new Promise(resolve => setTimeout(resolve, 1000));

  await User.deleteMany({});
  await Auction.deleteMany({});

  // Create admin
  adminUser = await User.create({
    name: 'Test Admin',
    email: 'admin@test.com',
    password: 'Admin@123',
    role: 'admin',
  });
  adminToken = adminUser.generateToken();

  // Create regular user
  regularUser = await User.create({
    name: 'Test User',
    email: 'user@test.com',
    password: 'User@1234',
    role: 'user',
  });
  userToken = regularUser.generateToken();
});

afterAll(async () => {
  await User.deleteMany({});
  await Auction.deleteMany({});
  await mongoose.connection.close();
});

// ==================== AUTH TESTS ====================
describe('Auth API', () => {
  test('POST /api/auth/register - should register a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'New User', email: 'new@test.com', password: 'NewUser@123' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('new@test.com');
    expect(res.body.user.password).toBeUndefined();
  });

  test('POST /api/auth/register - should reject duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Dup User', email: 'user@test.com', password: 'Pass@1234' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/auth/login - should login with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@test.com', password: 'User@1234' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
  });

  test('POST /api/auth/login - should reject wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@test.com', password: 'wrongpass' });

    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me - should return current user', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('user@test.com');
  });

  test('GET /api/auth/me - should reject unauthenticated request', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});

// ==================== AUCTION TESTS ====================
describe('Auction API', () => {
  const futureStart = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const futureEnd = new Date(Date.now() + 48 * 60 * 60 * 1000);

  test('POST /api/auctions - admin should create auction', async () => {
    const res = await request(app)
      .post('/api/auctions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Test Auction Bike',
        description: 'Test description for the auction bike listing.',
        bike: { make: 'Honda', model: 'CBR 600', year: 2021, condition: 'good' },
        startingPrice: 100000,
        startTime: futureStart,
        endTime: futureEnd,
        category: 'sport',
        location: { city: 'Hyderabad', state: 'Telangana' },
        images: [{ url: 'https://example.com/bike.jpg', isPrimary: true }],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    auctionId = res.body.data._id;
  });

  test('POST /api/auctions - regular user should not create auction', async () => {
    const res = await request(app)
      .post('/api/auctions')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Unauthorized Auction' });

    expect(res.status).toBe(403);
  });

  test('GET /api/auctions - should return auction list', async () => {
    const res = await request(app).get('/api/auctions');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('GET /api/auctions/:id - should return single auction', async () => {
    const res = await request(app).get(`/api/auctions/${auctionId}`);
    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe(auctionId);
  });

  test('GET /api/auctions/:id - should return 404 for non-existent', async () => {
    const res = await request(app).get('/api/auctions/64f1e8d5a1b2c3d4e5f60001');
    expect(res.status).toBe(404);
  });

  test('GET /api/auctions/stats - should return platform stats', async () => {
    const res = await request(app).get('/api/auctions/stats');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('liveAuctions');
  });
});

// ==================== ADMIN TESTS ====================
describe('Admin API', () => {
  test('GET /api/admin/stats - admin should access dashboard', async () => {
    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('users');
  });

  test('GET /api/admin/stats - user should not access admin', async () => {
    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  test('GET /api/admin/users - admin should list users', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

// ==================== HEALTH CHECK ====================
describe('Health Check', () => {
  test('GET /api/health - should return healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
  });
});
