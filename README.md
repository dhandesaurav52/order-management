# SignalX Pro

SignalX Pro is a full-stack Forex Trading Signal platform built for mobile and web with a Next.js frontend, Express API, PostgreSQL schema via Prisma, Socket.IO realtime delivery, compact dark UI, premium subscriptions, support chat, journal tracking, and Docker deployment.

## What’s Included

- User authentication with signup, login, email verification, forgot/reset password, profile, JWT auth, and optional Firebase backend verification route.
- Admin panel for instant or scheduled signal publishing, chart/audio uploads, premium-only delivery, broadcasts, user metrics, and pair analytics.
- User workspace with realtime signals, market ticker, history filters, like/bookmark actions, notifications, journal, support chat, leaderboard, referrals, and AI-style setup analysis.
- Realtime backend services for market stream simulation, Socket.IO broadcast rooms, notification fanout, and scheduled signal release.
- Production-oriented deployment assets: Dockerfiles, `docker-compose.yml`, Nginx reverse proxy config, env templates, Prisma schema, and seed data.

## Tech Stack

- Frontend: Next.js 15, React 19, Tailwind CSS, TypeScript
- Backend: Node.js, Express, Prisma, Socket.IO, TypeScript
- Database: PostgreSQL
- Auth: JWT with optional Firebase ID token verification route
- Payments: Stripe or Razorpay-ready checkout service with mock fallback for local testing
- Push Notifications: Firebase Cloud Messaging hooks when credentials are supplied
- Deployment: Docker, Nginx, VPS/Linux-ready structure

## Project Structure

```text
.
├── apps
│   ├── api
│   │   ├── prisma
│   │   └── src
│   └── web
│       ├── public
│       └── src
├── nginx
├── packages
│   └── shared
├── docker-compose.yml
└── README.md
```

## Local Development

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment files

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Important defaults:

- `apps/api/.env`
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `FRONTEND_URL`
  - `CORS_ORIGIN`
  - optional SMTP / Stripe / Razorpay / FCM credentials
- `apps/web/.env.local`
  - `NEXT_PUBLIC_API_URL=http://localhost:4000`
  - `NEXT_PUBLIC_SOCKET_URL=http://localhost:4000`

### 3. Start PostgreSQL

You can use your own PostgreSQL instance or start only the database from Docker:

```bash
docker compose up -d postgres
```

### 4. Push schema and seed demo data

```bash
npm run prisma:push --workspace @signalx-pro/api
npm run seed
```

### 5. Run the app

```bash
npm run dev
```

Frontend:

- [http://localhost:3000](http://localhost:3000)

Backend:

- [http://localhost:4000/health](http://localhost:4000/health)

## Seeded Accounts

- Admin
  - Email: `admin@signalxpro.com`
  - Password: `Admin@12345`
- Demo user
  - Email: `trader@signalxpro.com`
  - Password: `Trader@12345`

## Docker Deployment

Run the full stack:

```bash
docker compose up --build
```

Services:

- Nginx: `http://localhost`
- Web app: proxied through Nginx
- API: proxied through `/api`
- PostgreSQL: internal Docker network

The API container automatically runs:

1. `prisma db push`
2. `npm run seed`
3. `node dist/server.js`

## Production Notes

- The app uses a simulated live market stream by default so the UI and signal workflow work immediately. `MARKET_MODE=api` is stubbed for plugging in a real provider adapter.
- Stripe and Razorpay checkout creation are implemented. If provider secrets are missing, the backend returns a mock checkout flow so local testing still works.
- FCM push fanout is wired on the backend. Supply Firebase service account values in the API env file to enable device push sends.
- Firebase/Google login is supported on the backend through `/auth/firebase`, but the frontend does not bundle a Firebase SDK setup by default. Add your Firebase web config if you want a full Google sign-in button flow.
- AI trade analysis is implemented as a local heuristic analysis endpoint. Replace or extend it with your preferred LLM provider if needed.
- For horizontal scaling beyond a single realtime node, add Redis-backed Socket.IO adapters and a durable job scheduler for scheduled signal publishing.

## Main API Areas

- `/auth`
  - register, login, verify email, forgot/reset password, me, push token, firebase
- `/signals`
  - list, detail, market data, like, bookmark
- `/users`
  - profile, dashboard, journal, notifications, referrals
- `/chat`
  - support threads and messages
- `/subscriptions`
  - plans, checkout, confirm, payments, current subscription
- `/admin`
  - overview, users, signals CRUD, broadcasts, analytics
- `/content`
  - economic news, calendar, leaderboard
- `/ai`
  - trade analysis

## Future Extensions

- Replace simulated market data with a live forex market provider.
- Add true payment webhook verification for your final Stripe/Razorpay production setup.
- Add Firebase web SDK for Google sign-in and web push registration UX.
- Introduce Redis queues for high-volume broadcast and scheduler workloads.
