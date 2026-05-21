# QuotoraX — Vendor Quotation Comparison System

A college-project-ready full-stack vendor quotation management system.
Built with **MongoDB + Express.js + vanilla JavaScript frontend**.

## What it does

Companies need to buy things. Multiple vendors send quotations (price, lead time, terms) for the same product. This system collects all those quotes, lets you compare them side-by-side with an automated scoring algorithm (price 50% + lead time 25% + vendor rating 25%), and picks the best deal.

Pages: Dashboard · Companies · Vendors · Products · Quotations · **Compare Quotations** · User Management · Activity Log.

## Stack

| Layer       | Tech                                       |
|-------------|--------------------------------------------|
| Database    | MongoDB (Mongoose ODM)                     |
| Backend     | Node.js + Express.js                       |
| Auth        | JWT tokens + bcrypt password hashing       |
| Frontend    | Vanilla HTML/CSS/JS (single file)          |
| Fonts       | Plus Jakarta Sans + Fraunces (Google Fonts)|

No build step, no React, no webpack. Open the HTML file in a browser, run the server, and it works.

## Folder structure

```
quotorax-backend/
├── server.js              ← Express server + all API routes
├── models.js              ← Mongoose schemas (6 collections)
├── seed.js                ← Populates DB with demo data
├── package.json           ← npm dependencies
├── .env.example           ← Copy this to .env
├── public/
│   └── index.html         ← The whole frontend (single file)
└── README.md
```

## Setup (5 minutes)

### 1. Install Node.js and MongoDB

- **Node.js 18+**: <https://nodejs.org>
- **MongoDB** — pick one:
  - **Local install**: <https://www.mongodb.com/try/download/community>
  - **MongoDB Atlas (free cloud)**: <https://www.mongodb.com/cloud/atlas> — easier, recommended for college submission

### 2. Install dependencies

```bash
cd quotorax-backend
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Open `.env` and set:
- `MONGODB_URI` — your MongoDB connection string
  - Local: `mongodb://localhost:27017/quotorax`
  - Atlas: `mongodb+srv://username:password@cluster.mongodb.net/quotorax`
- `JWT_SECRET` — any long random string (used to sign tokens)
- `PORT` — defaults to 5000

### 4. Seed the database

```bash
npm run seed
```

This will populate MongoDB with:
- 6 users (admin, 2 managers, 2 analysts, 1 viewer)
- 7 companies, 12 vendors, 15 products, 38 quotations, 10 activities

### 5. Start the server

```bash
npm start
```

Open <http://localhost:5000> in your browser.

## Login credentials (seeded)

| Email                  | Password    | Role    |
|------------------------|-------------|---------|
| admin@quotorax.com     | admin123    | Admin   |
| sarah@quotorax.com     | sarah123    | Manager |
| arjun@quotorax.com     | arjun123    | Analyst |
| maya@quotorax.com      | maya123     | Analyst |
| rohit@quotorax.com     | rohit123    | Manager |

You can also click **Sign Up** on the login screen to create your own account.

## API endpoints (cheat sheet)

All endpoints except `/api/health`, `/api/auth/login`, `/api/auth/signup`
require an `Authorization: Bearer <token>` header.

| Method | Path                                | Purpose                                       |
|--------|-------------------------------------|-----------------------------------------------|
| GET    | `/api/health`                       | Server + DB status                            |
| POST   | `/api/auth/signup`                  | Create account, returns JWT                   |
| POST   | `/api/auth/login`                   | Authenticate, returns JWT                     |
| GET    | `/api/auth/me`                      | Get current user from token                   |
| GET    | `/api/companies`                    | List all companies                            |
| POST   | `/api/companies`                    | Create company                                |
| PUT    | `/api/companies/:id`                | Update company                                |
| DELETE | `/api/companies/:id`                | Delete company (blocks if has quotations)     |
| GET    | `/api/vendors`                      | List all vendors                              |
| POST   | `/api/vendors`                      | Create vendor                                 |
| PUT    | `/api/vendors/:id`                  | Update vendor                                 |
| DELETE | `/api/vendors/:id`                  | Delete vendor (blocks if has quotations)      |
| GET    | `/api/products`                     | List all products                             |
| POST   | `/api/products`                     | Create product                                |
| PUT    | `/api/products/:id`                 | Update product                                |
| DELETE | `/api/products/:id`                 | Delete product (blocks if has quotations)     |
| GET    | `/api/quotations`                   | List all quotations                           |
| POST   | `/api/quotations`                   | Create quotation                              |
| PUT    | `/api/quotations/:id`               | Update quotation                              |
| DELETE | `/api/quotations/:id`               | Delete quotation                              |
| POST   | `/api/quotations/:id/approve`       | Mark approved (logs activity)                 |
| POST   | `/api/quotations/:id/reject`        | Mark rejected (logs activity)                 |
| GET    | `/api/compare/:productId`           | Score all quotes for a product                |
| GET    | `/api/users`                        | List all users                                |
| POST   | `/api/users`                        | Create user (admin only)                      |
| PUT    | `/api/users/:id`                    | Update user (admin only)                      |
| DELETE | `/api/users/:id`                    | Delete user (admin only)                      |
| GET    | `/api/activities`                   | List activity log (newest first)              |
| DELETE | `/api/activities`                   | Clear activity log (admin only)               |

## Database schema (MongoDB collections)

**users** — `{ name, email (unique), password (bcrypt), role, status, joined }`
**companies** — `{ name, industry, city, country, contact, phone, created }`
**vendors** — `{ name, contact, email, phone, city, state, category, rating, since }`
**products** — `{ name, category, unit, spec }`
**quotations** — `{ companyId, vendorId, productId, qty, unitPrice, leadDays, validUntil, status, notes, created }`
**activities** — `{ type, text, actor, time, createdAt }`

Every collection auto-gets `createdAt` and `updatedAt` timestamps via Mongoose.

## How auth works

1. User signs up or logs in → server validates → server signs a JWT with `{id, name, role}` and a 7-day expiry
2. Browser stores the token in `localStorage` under `quotorax_token`
3. Every API call attaches `Authorization: Bearer <token>` header
4. Server's `requireAuth` middleware verifies the token on each request
5. Admin-only endpoints additionally use a `requireRole('admin')` check

Passwords are hashed with bcrypt (10 rounds) — never stored or returned in plaintext.

## How the comparison scoring works

For each product with 2+ quotations:

1. Normalize price → 1.0 for lowest, 0.0 for highest, linear scale
2. Normalize lead time → 1.0 for fastest, 0.0 for slowest
3. Normalize vendor rating → (rating − 1) / 4 (so 5★ = 1.0, 1★ = 0.0)
4. Composite score = 0.5 × price + 0.25 × lead + 0.25 × rating
5. Multiply by 100, round to integer → "82/100"

The vendor with the highest score is the "Best Overall Quote."

## Common issues

**"MongoDB connection failed"** — Your `MONGODB_URI` is wrong or MongoDB isn't running. Test it with `mongosh "your-uri-here"`.

**"No account found for that email"** after seeding — Run `npm run seed` again; passwords are checked against bcrypt hashes so the seed must complete successfully.

**Frontend loads but data is empty** — Check the browser DevTools Network tab. If `/api/companies` returns 401, your token is missing/expired — log out and log back in.

**Port already in use** — Change `PORT` in `.env` (e.g. to `5050`).

## Deploying for your college demo

- Use **MongoDB Atlas free tier** so you don't need to install MongoDB locally
- Deploy the Node server to **Render**, **Railway**, or **Fly.io** (all have free tiers)
- The frontend is served by the same Node server (single-origin), so no CORS configuration needed in production
- Don't forget to set `JWT_SECRET` and `MONGODB_URI` as environment variables in your hosting provider
