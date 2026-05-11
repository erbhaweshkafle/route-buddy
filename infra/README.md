# Infrastructure

Docker Compose stack that runs the full Routing Buddy backend: databases,
routing engine, API, and a reverse proxy.

## Layout

```
infra/
├── docker-compose.yml       # mongo, postgres, redis, osrm, backend, nginx
├── nginx/default.conf       # reverse proxy: :8080 -> backend:4000
├── postgres/init.sql        # analytics_events + activity_logs
└── osrm/
    ├── prepare.sh           # one-time: download + build Maryland graph
    ├── data/                # graph files (gitignored)
    └── README.md
```

## First run

```bash
# From the repo root
cp backend/.env.example backend/.env

# Build the OSRM graph (one-time, 2–5 min)
./infra/osrm/prepare.sh

# Bring everything up
docker compose -f infra/docker-compose.yml up --build
```

## Verify

```bash
curl -s http://localhost:8080/api/v1/health | jq
```

Expected (abbreviated):

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "dependencies": { "mongo": true, "postgres": true, "redis": true },
    "uptimeSec": 3
  },
  "message": "All systems healthy"
}
```

## Production notes (Contabo VPS)

Before deploying:

1. Remove the `ports:` entries on `mongo`, `postgres`, `redis`, `osrm` so only
   `nginx` is publicly reachable.
2. Switch the `backend` env file to a production `.env` with real secrets.
3. Add TLS to `nginx` (listen 443 ssl, certbot) and a server_name.
4. Set strong `POSTGRES_PASSWORD` and restrict Mongo with an auth user.
5. Enable Docker log rotation (`json-file` driver with `max-size` + `max-file`).
