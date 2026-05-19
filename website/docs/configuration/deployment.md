---
title: Deployment
sidebar_position: 2
description: Deploy Ospite Facile to Vercel, Docker, Fly.io or any Node-friendly platform.
---

# Deployment

Ospite Facile ships as a Next.js standalone app. Two paths are first-class: **Vercel** and **Docker**.

## Vercel (recommended for hosted)

```bash
npx vercel --prod
```

The shipped `vercel.json` configures:

- Region `fra1` (Frankfurt) — closest to Italian users and Italian regulators.
- Security headers (`Strict-Transport-Security`, `X-Content-Type-Options`, `Permissions-Policy`, `Referrer-Policy`).
- Cron-like scheduled functions for job processing.

Steps:

1. Push the repo to GitHub.
2. Import on Vercel and add every variable from [`.env.example`](https://github.com/ForliLabs/ospite-facile/blob/main/.env.example) to **Project Settings → Environment Variables**.
3. Set the build command to `npx prisma generate && next build`.
4. Set the database to **Turso libSQL** (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`).
5. Deploy.

## Docker (recommended for self-hosted)

```bash
docker compose up -d
```

The shipped `Dockerfile` is multi-stage, runs as non-root `nextjs`, and serves on port 3000.

```bash
docker build -t ospite-facile .
docker run -p 3000:3000 \
  --env-file .env.production \
  -v ospite-data:/app/data \
  --name ospite-facile \
  ospite-facile
```

Health check endpoint: `GET /api/health` returns `200` when DB and core services are reachable.

## Behind a reverse proxy

A minimal Caddy config:

```caddyfile
app.example.com {
  encode zstd gzip
  reverse_proxy localhost:3000
  header {
    Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
    X-Content-Type-Options "nosniff"
    Referrer-Policy "strict-origin-when-cross-origin"
  }
}
```

## Background jobs

The job engine is **embedded** — no separate worker process is required. Long-running tasks (Alloggiati filings, iCal sync, comms delivery) run inside the Next.js process and survive across requests.

For very high volume, run a dedicated worker:

```bash
NODE_ROLE=worker node .next/standalone/server.js
```

`NODE_ROLE=worker` disables HTTP serving and runs only the job loop.

## Database migrations

Prisma migrations live in `prisma/migrations/`. Apply them on every deploy:

```bash
npx prisma migrate deploy
```

The release script (`scripts/release.sh`) chains:

```text
prisma migrate deploy → next build → restart
```

## Scaling

| Knob | Effect |
|---|---|
| Vercel concurrency | Auto-scales HTTP requests |
| Job worker replicas | Scale background throughput |
| Turso replicas | Read-replicate the database close to users |
| Upstash Redis | Required at >1 worker replica for distributed locks |

## Disaster recovery

- Turso supports point-in-time recovery — enable it in the Turso dashboard.
- R2 bucket versioning keeps document scans recoverable.
- Daily Stripe export to R2 (`scripts/export-stripe.ts`) is run on a cron.
- Restore drill: see `docs/runbooks/restore.md` in the repo.
