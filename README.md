# 🏍️ BikeAuc — Motorcycle Auction Platform

A production-grade, full-stack motorcycle auction platform built with the MERN stack. Supports multiple simultaneous live auctions, real-time bidding via WebSockets, automated lifecycle management, and a modern admin console.

---

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Seed Data](#seed-data)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Security](#security)
- [Testing](#testing)
- [Deployment](#deployment)
- [Assumptions & Trade-offs](#assumptions--trade-offs)

---

## ✨ Features

### Buyer
- Browse upcoming, live, and past auctions with rich filtering (make, category, price range, search)
- Real-time bidding with live price updates via Socket.io
- Bid validation (minimum increment enforcement, anti-sniping warnings)
- Personal watchlist per auction
- Profile dashboard: bid history, won auctions, total spent
- Live countdown timers on every auction card and detail page

### Admin
- Dashboard with platform-wide stats (revenue, user count, bid volume, live auctions)
- Create auctions with full bike specification form
- Update auction status manually (upcoming → live → ended/sold/cancelled)
- Toggle featured flag to surface auctions on the homepage
- User management: view all users, activate/deactivate accounts

### Platform
- Auction lifecycle auto-managed by a 1-minute cron scheduler (upcoming → live, live → ended/sold)
- Socket.io rooms per auction — efficient real-time broadcasting, only subscribed clients receive updates
- Winston structured logging with daily rotating log files in production
- Global error handling with distinct codes for validation, auth, duplicate key, and cast errors
- Rate limiting (100 req / 15 min per IP) and security headers via Helmet

---

## 🛠 Tech Stack

| Layer      | Technology                          |
|------------|--------------------------------------|
| Frontend   | React 18, React Router v6, Axios     |
| Realtime   | Socket.io (client + server)          |
| Backend    | Node.js, Express 5                   |
| Database   | MongoDB (via Mongoose ODM)           |
| Auth       | JSON Web Tokens (jsonwebtoken)       |
| Scheduling | node-cron                            |
| Logging    | Winston + winston-daily-rotate-file  |
| Testing    | Jest + Supertest                     |
| Security   | Helmet, bcryptjs, express-rate-limit |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────┐
│                    React SPA (CRA)                  │
│  Pages: Home, Auctions, AuctionDetail, Auth,        │
│         Profile, Admin                              │
│  State: AuthContext, per-component useState         │
│  Realtime: socket.io-client (singleton hook)        │
└───────────────────────┬─────────────────────────────┘
                        │ HTTP/REST + WebSocket
┌───────────────────────▼─────────────────────────────┐
│              Express API Server (:5000)              │
│                                                     │
│  Routes: /api/auth  /api/auctions  /api/admin        │
│  Middleware: Helmet, CORS, Rate-limit, Morgan        │
│  Auth: JWT Bearer (protect / adminOnly)              │
│  Error: asyncHandler wrapper + global errorHandler  │
│  WebSocket: Socket.io with JWT handshake auth        │
│  Cron: node-cron (every minute) — lifecycle mgmt    │
│  Logging: Winston (console dev / rotating file prod) │
└───────────────────────┬─────────────────────────────┘
                        │ Mongoose ODM
┌───────────────────────▼─────────────────────────────┐
│           MongoDB (Compass-compatible)               │
│  Collections: users, auctions                        │
│  Indexes: status+time, seller, bike.make             │
└─────────────────────────────────────────────────────┘
```

### Auction Lifecycle State Machine

```
  [created]
      │
      ▼
  UPCOMING  ──(startTime reached, cron)──►  LIVE
                                              │
                    ┌─────────────────────────┤
                    │                         │
              (endTime reached)         (admin cancel)
                    │                         │
                    ▼                         ▼
              ENDED / SOLD              CANCELLED
```

- `UPCOMING → LIVE`: cron checks `startTime <= now` every minute
- `LIVE → ENDED`: no bids placed; winner field empty
- `LIVE → SOLD`: at least one bid; winner = highest bidder; user stats updated
- All transitions broadcast a Socket.io event to connected clients

### Real-time Flow

```
Client joins auction room
        │
        ▼
User submits bid ──► POST /api/auctions/:id/bid
        │
        ▼
Server validates → updates DB → calls broadcastBid()
        │
        ▼
Socket.io emits "bid:new" to ALL clients in room
        │
        ▼
All connected clients update price & bid history live
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **MongoDB** running locally (default: `mongodb://localhost:27017`) or a MongoDB Atlas URI
- **npm** ≥ 9

### 1. Clone & Install

```bash
git clone <repo-url>
cd bikeauc

# Install root, server, and client dependencies in one command
npm run install:all
```

Or manually:

```bash
npm install
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/bikeauc
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRES_IN=7d
NODE_ENV=development
CLIENT_URL=http://localhost:3000
```

### 3. Seed the Database

```bash
cd server
npm run seed
```

This creates:
- **1 Admin**: `admin@bikeauc.com` / `Admin@123`
- **4 Regular Users**: `rahul@example.com`, `priya@example.com`, `arjun@example.com`, `sneha@example.com` — all with password `User@1234`
- **10 Auctions**: 3 live, 4 upcoming, 3 ended/sold — with real bike data, bid history, and Unsplash images

### 4. Run in Development

From the project root:

```bash
npm run dev
```

This starts both server (`:5000`) and client (`:3000`) concurrently.

Or separately:

```bash
# Terminal 1 — API server
cd server && npm run dev

# Terminal 2 — React dev server
cd client && npm start
```

Open **http://localhost:3000** in your browser.

---

## 🔧 Environment Variables

| Variable         | Required | Default                              | Description                     |
|------------------|----------|--------------------------------------|---------------------------------|
| `PORT`           | No       | `5000`                               | API server port                 |
| `MONGODB_URI`    | Yes      | —                                    | MongoDB connection string        |
| `JWT_SECRET`     | Yes      | —                                    | Secret for signing JWTs         |
| `JWT_EXPIRES_IN` | No       | `7d`                                 | JWT expiry                      |
| `NODE_ENV`       | No       | `development`                        | `development` or `production`   |
| `CLIENT_URL`     | No       | `http://localhost:3000`              | CORS allowed origin             |

---

## 🌱 Seed Data

The seed script (`server/seed.js`) populates the database with realistic data for immediate testing.

**Demo Credentials:**

| Role  | Email                  | Password   |
|-------|------------------------|------------|
| Admin | admin@bikeauc.com      | Admin@123  |
| User  | rahul@example.com      | User@1234  |
| User  | priya@example.com      | User@1234  |
| User  | arjun@example.com      | User@1234  |
| User  | sneha@example.com      | User@1234  |

**Seeded Auctions (10 total):**

| Status   | Count | Examples                                        |
|----------|-------|-------------------------------------------------|
| Live     | 3     | KTM Duke 390, Kawasaki Ninja 650, RE Himalayan  |
| Upcoming | 4     | BMW G 310 R, Triumph Street Triple, and more    |
| Ended    | 2     | Bajaj Dominar 400, Yamaha MT-15                 |
| Sold     | 1     | Honda CB500F (sold to winning bidder)           |

Re-run the seed at any time:

```bash
cd server && npm run seed
```

> ⚠️ The seed script drops existing `users` and `auctions` collections before re-seeding.

---

## 📡 API Reference

All endpoints are prefixed with `/api`.

### Auth — `/api/auth`

| Method | Path               | Auth | Description            |
|--------|--------------------|------|------------------------|
| POST   | `/register`        | —    | Register new user      |
| POST   | `/login`           | —    | Login, returns JWT     |
| GET    | `/me`              | ✅   | Get current user       |
| PUT    | `/profile`         | ✅   | Update name/phone      |
| PUT    | `/change-password` | ✅   | Change password        |

### Auctions — `/api/auctions`

| Method | Path         | Auth       | Description                          |
|--------|--------------|------------|--------------------------------------|
| GET    | `/`          | Optional   | List auctions (filter/sort/paginate) |
| GET    | `/stats`     | —          | Platform stats                       |
| GET    | `/:id`       | Optional   | Get single auction + bids            |
| POST   | `/`          | Admin only | Create auction                       |
| PUT    | `/:id`       | Admin only | Update auction                       |
| DELETE | `/:id`       | Admin only | Delete auction                       |
| POST   | `/:id/bid`   | ✅         | Place a bid                          |
| POST   | `/:id/watch` | ✅         | Toggle watchlist                     |

**Query params for `GET /`:**

| Param      | Type   | Example          |
|------------|--------|------------------|
| `status`   | string | `live`           |
| `category` | string | `sport`          |
| `search`   | string | `royal enfield`  |
| `minPrice` | number | `50000`          |
| `maxPrice` | number | `300000`         |
| `make`     | string | `Kawasaki`       |
| `sort`     | string | `endTime` / `currentPrice` / `bids` |
| `page`     | number | `1`              |
| `limit`    | number | `12`             |

### Admin — `/api/admin`

| Method | Path                      | Auth       | Description              |
|--------|---------------------------|------------|--------------------------|
| GET    | `/stats`                  | Admin only | Dashboard statistics     |
| GET    | `/users`                  | Admin only | List all users           |
| PUT    | `/users/:id/toggle`       | Admin only | Activate/deactivate user |
| PUT    | `/auctions/:id/status`    | Admin only | Update auction status    |
| PUT    | `/auctions/:id/feature`   | Admin only | Toggle featured flag     |

### Socket.io Events

**Client → Server:**

| Event           | Payload        | Description            |
|-----------------|----------------|------------------------|
| `auction:join`  | `{ auctionId }`| Subscribe to room      |
| `auction:leave` | `{ auctionId }`| Unsubscribe from room  |

**Server → Client:**

| Event            | Payload                          | Description              |
|------------------|----------------------------------|--------------------------|
| `bid:new`        | `{ auctionId, bid, currentPrice }`| New bid placed           |
| `auction:update` | `{ auctionId, status, winner }`  | Auction status changed   |

---

## 📁 Project Structure

```
bikeauc/
├── package.json              # Root: concurrently scripts
├── server/
│   ├── index.js              # Entry point — Express + Socket.io + Cron
│   ├── .env.example
│   ├── seed.js               # Database seeder
│   ├── jest.config.js
│   ├── config/
│   │   └── database.js       # Mongoose connection
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── auctionController.js
│   │   └── adminController.js
│   ├── middleware/
│   │   ├── auth.js           # JWT protect / adminOnly / optionalAuth
│   │   └── errorHandler.js   # asyncHandler + global error handler
│   ├── models/
│   │   ├── User.js
│   │   └── Auction.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── auctions.js
│   │   └── admin.js
│   ├── utils/
│   │   ├── logger.js         # Winston
│   │   ├── socket.js         # Socket.io setup
│   │   └── scheduler.js      # node-cron lifecycle management
│   └── tests/
│       └── api.test.js
└── client/
    ├── public/
    └── src/
        ├── App.js
        ├── index.js
        ├── index.css          # Design system (dark racing theme)
        ├── context/
        │   └── AuthContext.js
        ├── components/
        │   ├── auction/
        │   │   └── AuctionCard.js
        │   └── common/
        │       ├── Navbar.js
        │       └── ProtectedRoute.js
        ├── hooks/
        │   └── useSocket.js
        ├── pages/
        │   ├── Home.js
        │   ├── Auctions.js
        │   ├── AuctionDetail.js
        │   ├── Auth.js
        │   ├── Profile.js
        │   └── Admin.js
        └── utils/
            ├── api.js         # Axios instance + API helpers
            └── format.js      # Currency, date, time helpers
```

---

## 🔒 Security

| Concern               | Implementation                                            |
|-----------------------|-----------------------------------------------------------|
| Password hashing      | bcryptjs (salt rounds: 12)                                |
| Auth tokens           | JWT with configurable expiry (default 7 days)             |
| HTTP headers          | Helmet (XSS, HSTS, noSniff, frameguard)                  |
| Rate limiting         | 100 requests / 15 min per IP via express-rate-limit       |
| Input validation      | Mongoose schema validation + controller-level checks      |
| Socket auth           | JWT verified on Socket.io handshake before room join      |
| Admin routes          | Separate `adminOnly` middleware on every admin endpoint   |
| CORS                  | Explicit origin allow-list (CLIENT_URL env var)           |

**Known trade-offs:**
- JWT stored in `localStorage` (vs `httpOnly` cookies). Simple for a SPA but susceptible to XSS. In production, migrate to `httpOnly` + `SameSite=Strict` cookies.
- No refresh token rotation. Token expiry is the only revocation mechanism.

---

## 🧪 Testing

```bash
cd server
npm test
```

Tests cover (via Jest + Supertest):

- **Auth**: register, duplicate email rejection, login, wrong password, authenticated `/me`, unauthenticated access
- **Auctions**: admin create, user create rejection, list, single fetch, 404 handling, stats
- **Admin**: dashboard stats, non-admin access rejection, user list
- **Health**: `GET /health` endpoint

Run with coverage:

```bash
npm test -- --coverage
```

---

## 🚢 Deployment

### Environment Preparation

1. Set `NODE_ENV=production`
2. Use a strong random `JWT_SECRET` (min 32 chars)
3. Point `MONGODB_URI` to a managed Atlas cluster
4. Set `CLIENT_URL` to your frontend domain

### Option A — Single Server (Serve React build from Express)

```bash
# Build client
cd client && npm run build

# Add to server/index.js (production static serving already included)
# The server serves client/build at "/" in production mode

cd server && node index.js
```

### Option B — Separate Deployments

| Service            | Platform                       |
|--------------------|--------------------------------|
| React SPA          | Vercel / Netlify / S3+CloudFront |
| Express API        | Railway / Render / EC2 / ECS   |
| MongoDB            | MongoDB Atlas (M0 free tier)   |

**Express on Railway/Render:**

```bash
# Start command
node server/index.js

# Build command (if monorepo)
cd server && npm install
```

**React on Vercel:**

```bash
# Root directory: client
# Build command: npm run build
# Output directory: build
```

### Docker (Optional)

```dockerfile
# server/Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["node", "index.js"]
```

```bash
docker build -t bikeauc-server ./server
docker run -p 5000:5000 --env-file server/.env bikeauc-server
```

---

## ⚖️ Assumptions & Trade-offs

### Assumptions

1. **Admin-only auction creation.** Sellers don't self-list motorcycles. An admin curates all auctions. This simplifies trust, moderation, and avoids a seller verification flow.

2. **Indian market.** All prices are in Indian Rupees (₹ / INR). Location defaults suggest Hyderabad, Telangana.

3. **Unsplash images for seed data.** Real product image upload (S3 + Multer) is not implemented; auctions accept image URLs. A full implementation would add a `/upload` endpoint.

4. **1-minute cron granularity.** Auction start/end times are honored within ±1 minute. For millisecond precision, a message queue (BullMQ + Redis) would be the right tool.

5. **Single-server Socket.io.** The Socket.io setup assumes a single Node process. Horizontal scaling would require `@socket.io/redis-adapter` for pub/sub across instances.

### Trade-offs

| Decision | Chosen | Alternative | Reason |
|---|---|---|---|
| Auth storage | localStorage JWT | httpOnly cookie | Simpler for SPA; cookie approach requires CSRF protection |
| Scheduler | node-cron | BullMQ + Redis | Zero extra infra; sufficient for assignment scale |
| Image storage | URL strings | S3 + Multer | Avoids AWS setup; demonstratable without cloud keys |
| State management | React Context | Redux / Zustand | Sufficient for this scale; less boilerplate |
| Socket scaling | Single process | Redis adapter | Single server adequate for demo/internship scope |
| DB indexing | 3 compound indexes | Full-text search | Covers query patterns without Elasticsearch overhead |
| Test coverage | Happy paths + auth | Full branch coverage | Demonstrates testing approach; not exhaustive |

---

## 👥 Demo Walkthrough

1. **Open** http://localhost:3000
2. **Browse** the homepage — see featured live auctions and upcoming events
3. **Register** a new account or use `rahul@example.com` / `User@1234`
4. **Click any live auction** → watch the real-time countdown
5. **Place a bid** — enter an amount and click Bid Now
6. **Open a second browser tab** → bids appear instantly on both screens (Socket.io)
7. **Login as admin** (`admin@bikeauc.com` / `Admin@123`) → visit `/admin`
8. **Create a new auction** via the "+ New Auction" button
9. **Change auction status** via the dropdown in the Auctions table

---

*Built with ❤️ for the Software Engineering Internship Assignment.*
