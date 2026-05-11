# Routing Buddy

Logistics SaaS for delivery drivers and small courier operations. USA-first MVP.

- Scan shipping labels
- Store parcel data
- Optimize delivery routes (OSRM)
- Map + delivery workflow
- Subscriptions, ads for free users, admin panel

## Monorepo layout

```
route-buddy/
├── backend/     # Node.js + Express API (TypeScript) — /api/v1
├── mobile/      # React Native (Expo) — driver app            (later)
├── admin/       # React + Vite admin panel                     (later)
├── infra/       # docker-compose, nginx, osrm, postgres init
└── docs/        # architecture, schema, api                    (later)
```

## Current status

**Step 2 of the build plan: backend skeleton + infra.** No feature code yet —
just a running Express health check wired to Mongo, Postgres, Redis, and OSRM.

## Quick start (local, Docker)

Prereqs: Docker + Docker Compose.

```bash
cd infra
cp ../backend/.env.example ../backend/.env
./osrm/prepare.sh            # one-time: download + preprocess Maryland OSM
docker compose up --build
```

Then:

```bash
curl http://localhost:8080/api/v1/health
# { "success": true, "data": { "status": "ok", ... }, "message": "..." }
```

Services exposed on the host:

| Service     | Port |
| ----------- | ---- |
| Nginx (API) | 8080 |
| Backend     | 4000 |
| MongoDB     | 27017 |
| Postgres    | 5432 |
| Redis       | 6379 |
| OSRM        | 5000 |

## Tech stack

- **Backend:** Node.js 22 LTS, Express, TypeScript
- **DBs:** MongoDB (app data), PostgreSQL (logs/analytics), Redis (cache/sessions)
- **Routing:** OSRM (Maryland extract for MVP)
- **Auth:** JWT + refresh, Twilio OTP, Google OAuth, Stripe for subscriptions
- **Mobile:** React Native (Expo), Redux Toolkit, Axios, react-native-maps
- **Admin:** React + Vite
- **DevOps:** Docker, Docker Compose, Nginx
