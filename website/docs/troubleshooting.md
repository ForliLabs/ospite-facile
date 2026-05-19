---
title: Troubleshooting
sidebar_position: 91
description: Diagnose common issues quickly.
---

# Troubleshooting

A field guide to the most common problems and their fixes.

## Setup

### `prisma db push` fails with `EACCES`

The local SQLite file lives at `./dev.db`. The parent directory needs to be writable. On macOS / Linux:

```bash
chmod u+w .
```

If you're inside a Docker mount, ensure the host directory permissions match the container's user.

### `Module not found: @prisma/client`

You probably skipped the generate step.

```bash
npx prisma generate
```

Add it to your post-install script so future fresh clones don't hit this:

```json
{ "scripts": { "postinstall": "prisma generate" } }
```

### Port 3000 already in use

```bash
PORT=3001 npm run dev
```

Or kill whatever's bound to 3000:

```bash
lsof -i :3000
kill <pid>
```

## Authentication

### Login returns 401 with a seeded user

The seed was re-run and the password hash changed. Re-seed and reuse the printed credentials:

```bash
curl -X POST http://localhost:3000/api/seed?reset=1
```

### "CSRF token missing"

Session-based requests need the token. Fetch it first:

```bash
TOKEN=$(curl -s -b cookies.txt http://localhost:3000/api/auth/csrf | jq -r .token)
```

API key requests don't need CSRF — switch to a `Authorization: Bearer …` header instead.

## Sync &amp; channels

### iCal pull returns 0 imports

- Wrong URL — re-copy from the channel, the link must end in `.ics`.
- The channel calendar is empty or unpublished.
- Channel rate-limited you — wait 15 minutes and check `/admin/jobs`.

### Duplicate bookings appearing

Both channels surfaced the same booking. The conflict detector should have flagged it under **Calendar → Conflicts**. If not, force a re-evaluation:

```bash
curl -X POST http://localhost:3000/api/calendar/reconcile \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "propertyId": "prp_01HXYZ" }'
```

### Channel calendar doesn't reflect direct bookings

You forgot to import the Ospite Facile feed back into the channel. See [Connect Airbnb](./guides/connect-airbnb#step-3--push-your-ospite-facile-calendar-back-to-the-channels).

## Compliance

### Alloggiati Web returns 401

The `WSKEY` expired. Issue a new one in the Questura portal and update `.env`. The error message includes the exact code from the Questura.

### Schedina rejected with "Cittadinanza non valida"

The guest's country code didn't translate to a valid ISTAT state code. Almost always a fix on the booking — open it, correct the country, and click **Re-file**.

### Tax calculation looks wrong

The municipality may not be enabled in `src/lib/data/municipalities.ts`, falling back to the regional default. Either add the comune or override per-property in **Property → Tax overrides**.

### ISTAT submission says "draft not approved"

The auto-submit window is 72 hours by default. Approve manually:

```bash
curl -X POST http://localhost:3000/api/compliance/istat/submit \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "draftId": "ist_01HXYZ" }'
```

## Comms

### Guest messages stop sending after 11 PM

Quiet hours are working as designed. To change them: **Settings → Tenant → Quiet hours**.

### AI concierge replies are nonsense

Provide it with context. Check **Settings → House manual** — the AI uses it as retrieval input. Without one, responses are generic.

## Performance

### Dashboard is slow with thousands of bookings

The pagination defaults to 50. If you customized the page query, ensure indexes:

```bash
npx prisma migrate dev --name add-booking-indexes
```

Indexes on `(tenantId, status, checkIn)` and `(tenantId, propertyId, checkIn)` cover 90% of dashboard reads.

## Still stuck?

Open a [GitHub Discussion](https://github.com/ForliLabs/ospite-facile/discussions) with the `requestId` from any error response — we can trace from there.
