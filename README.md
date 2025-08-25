# Lead Management Backend (Render-ready)

Express + MongoDB (Mongoose) API for the Lead Management System.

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
