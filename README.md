# Lead Management Backend (Render-ready)

Express + MongoDB (Mongoose) API for the Lead Management System.

## Project layout

This repository is a monorepo with two top-level folders:

- `frontend/` — React app (SPA) that consumes this API.
- `backend/` — Express + Mongoose REST API (this folder).

You can deploy the backend independently by pushing only the `backend/` folder to its own GitHub repository.

## Backend directory overview

Inside `backend/`:

- `app.js` — Entry point. Creates Express app, configures CORS, middleware, routes, and server.
- `routes/` — Route modules (e.g., `auth.js`). Mounted under `/api/auth` etc.
- `middleware/` — Custom middleware (e.g., `auth.js` for JWT protect).
- `models/` — Mongoose models (`User.js`, `Lead.js`) with timestamps (`createdAt`, `updatedAt`).
- `controllers/` — Place for route handlers if you split logic from routes (optional, scaffolded).
- `init/seed.js` — Seeding utilities for test data (optional).
- `utils/` — Helpers (optional, scaffolded).
- `package.json` — Node metadata and scripts (`npm start`).
- `.env.example` — Sample environment variables for local/dev and Render.
- `.gitignore` — Ignores `node_modules/` and `.env`.

## Architecture & implementation (simple)

- **Server**: Express application with JSON parsing, cookie parsing, and CORS.
- **Security**: JWT-based auth via httpOnly cookies. `protect` middleware guards all lead routes.
- **Persistence**: MongoDB via Mongoose models:
  - `User` — for authentication.
  - `Lead` — lead fields (status, source, score, lead_value, etc.) with `createdAt/updatedAt` timestamps.
- **Leads API**: Server-side pagination, search, and filtering. Dates filter/sort by `createdAt`.
- **CORS**: Configurable allowlist using `CORS_ORIGIN` (comma-separated origins). Localhost allowed in dev.
- **Operational**: Health/test route at `GET /test`.

## Run locally

1. Copy `.env.example` to `.env` and fill the values.
2. Install and start:

```bash
npm install
npm run start
```

The server listens on `PORT` (default 8080).

## Environment variables

- PORT: server port (e.g., 8080)
- NODE_ENV: `development` or `production`
- MONGODB_URI: MongoDB Atlas connection string
- JWT_SECRET: strong random secret
- JWT_EXPIRES_IN: e.g., `7d`
- CORS_ORIGIN: comma-separated allowlist of frontend origins.
  - Example: `https://your-frontend.vercel.app,https://www.yourdomain.com`
- COOKIE_DOMAIN (optional): cookie domain (generally leave unset for cross-site cookies)

## CORS & Cookies

- CORS is restricted by `CORS_ORIGIN` in production.
- Credentials (cookies) are enabled (`withCredentials`).
- Ensure your frontend uses `withCredentials: true` and its base URL points to this API.

## Render deployment

1. Push this `backend/` to its own repository (or use an existing one).
2. In Render:
   - New > Web Service > Connect your repo.
   - Environment: Node
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Root Directory: `/` (the repo should contain this backend only)
   - Set Environment Variables:
     - `NODE_ENV=production`
     - `PORT=8080` (Render provides `PORT`; the app already uses it)
     - `MONGODB_URI=<your MongoDB Atlas connection string>`
     - `JWT_SECRET=<random-strong-secret>`
     - `JWT_EXPIRES_IN=7d`
     - `CORS_ORIGIN=https://your-frontend.vercel.app` (add more origins comma-separated if needed)

3. Deploy and test `/test` endpoint.

## Notes

- All lead routes are protected by JWT httpOnly cookie auth (`/api/auth/login` sets the cookie).
- Server-side pagination and filtering exist on `GET /leads`.
- Dates filter/sort by `createdAt` (Mongoose timestamps).
