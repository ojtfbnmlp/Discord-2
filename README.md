# PulseCord

PulseCord is a local-first community chat prototype. The repository keeps the Android Flutter demo and adds a React/PWA client plus a TypeScript API foundation.

## Run the web app locally

Requirements: Node.js 22+ and Docker Compose.

```sh
cp .env.example .env
docker compose up -d postgres redis minio
npm install
npm run db:generate
npm run db:migrate -- --name initial
npm run db:seed
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Without a running API the client opens in local demo mode and keeps demo state in browser storage.

The seed account is `demo@pulsecord.local`. Set `PULSECORD_DEMO_PASSWORD` in `.env` to a random password of at least 12 characters; the seed command refuses to run without it.

The API listens on port `4000`; health check: `/api/health`. PostgreSQL, Redis and MinIO ports are `5432`, `6379`, and `9000` (console `9001`).

## Build and tests

```sh
npm test
npm run build
```

The web PWA is emitted to `apps/web/dist`. The existing Android debug and release APK workflow is separate and remains available under GitHub Actions.

## Current vertical slice

- Responsive server rail, channel sidebar, channel members, DMs and mock voice connection controls.
- Local-first messages with reply, reactions, markdown basics, presence and server/channel creation.
- Express API with password hashing, short-lived JWT access tokens, server/channel authorization, message persistence, rate limits and Socket.IO channel/typing events.
- PostgreSQL/Prisma schema for identity, servers, channels, messages, moderation, shop, quests and the opt-in Discord bridge foundation.

Voice/video media transport, Discord OAuth/bridge credentials and payment processing require their respective secrets and external providers; the demo does not pretend those integrations are live.
