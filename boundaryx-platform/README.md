# BoundaryX — Cricket Tournament & Auction Platform

A professional full-stack starter for an IPL-inspired cricket platform.

## Stack
- Frontend: React + Vite + React Router + Socket.IO client
- Backend: Node.js + Express + Socket.IO
- Database: MySQL 8+
- Authentication: JWT + bcrypt
- Styling: Custom responsive CSS

## Included modules
- Authentication and role-aware navigation
- Tournament dashboard
- Tournament, team and player management APIs
- Auction room with live bid events
- MySQL schema and starter seed data
- Responsive React UI with dashboard, players, teams and auction pages

> This is a development starter, not a production-deployed service. Configure secrets, HTTPS, backups, rate limits, audit logging and payment/identity workflows before public launch.

## Requirements
- Node.js 20+
- MySQL 8+
- npm

## 1. Database
Create a database and load the schema:

```bash
mysql -u root -p < server/database/schema.sql
mysql -u root -p < server/database/seed.sql
```

## 2. Backend
```bash
cd server
cp .env.example .env
npm install
npm run dev
```
Edit `.env` with your MySQL credentials and a long random JWT secret.

Backend runs at `http://localhost:4000`.

## 3. Frontend
Open another terminal:
```bash
cd client
npm install
npm run dev
```
Open the Vite URL, normally `http://localhost:5173`.

## Demo login
Seed data creates:
- Email: `admin@boundaryx.local`
- Password: `BoundaryX@123`

Change this password immediately. The seed password is for local development only.

## API overview
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET/POST /api/tournaments`
- `GET/POST /api/players`
- `GET/POST /api/teams`
- `GET /api/auctions/:id`
- `POST /api/auctions/:id/start`
- `POST /api/auctions/:id/bid`
- `POST /api/auctions/:id/close-player`

Socket events:
- Client joins: `auction:join` with `{ auctionId }`
- Server emits: `auction:state`, `auction:bid`, `auction:error`

## Important auction integrity notes
The API validates that:
- The auction is live.
- The player belongs to the auction's tournament.
- The team belongs to the same tournament.
- The team has enough remaining purse.
- The bid meets the configured increment.

For production, route all auction writes through a single transaction/locking strategy (already used in the bid endpoint), add idempotency keys, audit trails and automated concurrency tests.
