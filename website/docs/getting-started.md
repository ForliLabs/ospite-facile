---
title: Getting Started
sidebar_position: 2
description: Clone, configure and run Ospite Facile locally in under five minutes.
---

# Getting Started

This guide gets you from a fresh machine to a running Ospite Facile dashboard with seeded demo data in **about five minutes**.

## Prerequisites

| Tool | Version | Why |
|---|---|---|
| Node.js | ≥ 20.0 | Next.js 16 requires modern Node |
| npm | ≥ 9 | Lockfile format `v3` |
| Git | any recent | Clone the repository |
| OpenSSL | any | Generate session secrets |

:::tip
On macOS: `brew install node git`. On Ubuntu: `sudo apt install nodejs npm git`.
:::

## 1. Clone and install

```bash
git clone https://github.com/ForliLabs/ospite-facile.git
cd ospite-facile
npm ci
```

`npm ci` installs from the lockfile exactly — fast and reproducible.

## 2. Configure environment

Copy the example file:

```bash
cp .env.example .env
```

Generate the three required secrets:

```bash
echo "SESSION_SECRET=$(openssl rand -hex 32)"     >> .env
echo "CSRF_SECRET=$(openssl rand -hex 32)"        >> .env
echo "ENCRYPTION_KEY=$(openssl rand -hex 32)"     >> .env
```

The defaults in `.env.example` already wire a local SQLite database at `./dev.db`, so you can skip every other integration for now.

:::info
Stripe, Resend, Twilio, OpenAI and Alloggiati Web are all **optional** in development. Ospite Facile degrades gracefully when API keys are missing — features show a clear "not configured" state instead of crashing. See [Configuration → Integrations](./configuration/integrations) for the full matrix.
:::

## 3. Provision the database

```bash
npx prisma generate
npx prisma db push
```

This generates the typed client and creates the SQLite schema. You should see 63 tables created.

## 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You'll see the marketing landing page.

## 5. Seed demo data (optional, but recommended)

In a second terminal:

```bash
curl -X POST http://localhost:3000/api/seed
```

This creates:

- A demo owner account: `demo@ospitefacile.it` / `demo1234`
- Two properties in Forlì and Bertinoro
- A handful of bookings across the next 90 days
- Sample cleaning tasks, messages and a pricing rule set

Sign in at `/auth/login` and explore the dashboard.

## 6. Run the test suite

```bash
npm test          # Jest unit + integration
npm run test:e2e  # Playwright end-to-end
```

All tests should pass against the seeded database.

## What's next?

You now have a working Ospite Facile instance. Pick a path:

- **Connect a real channel** → [Guides → Connect Airbnb](./guides/connect-airbnb)
- **Understand the architecture** → [Core Concepts → Architecture](./concepts/architecture)
- **Wire up compliance** → [Compliance → Alloggiati Web](./compliance/alloggiati-web)
- **Talk to the API** → [API Reference → Overview](./api/overview)
- **Ship to production** → [Configuration → Deployment](./configuration/deployment)

## Troubleshooting

| Symptom | Fix |
|---|---|
| `prisma db push` fails with `EACCES` | Make sure `./dev.db` parent dir is writable. |
| Port 3000 already in use | `PORT=3001 npm run dev` |
| `Module not found: @prisma/client` | Re-run `npx prisma generate`. |
| Login returns 401 with seeded user | Re-seed: `curl -X POST localhost:3000/api/seed?reset=1` |

For anything else, see [Troubleshooting](./troubleshooting).
