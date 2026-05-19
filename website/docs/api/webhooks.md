---
title: Webhooks
sidebar_position: 6
description: Subscribe to Ospite Facile events, verify signatures, handle retries.
---

# Webhooks

Webhooks deliver state changes to your systems in near real time.

## Event catalog

| Event | Fires when |
|---|---|
| `booking.created` | A new booking lands (any channel) |
| `booking.confirmed` | Booking enters `CONFIRMED` |
| `booking.checkedIn` | Booking enters `CHECKED_IN` |
| `booking.checkedOut` | Booking enters `CHECKED_OUT` |
| `booking.canceled` | Booking enters `CANCELED` |
| `booking.updated` | Mutable fields change |
| `schedina.filed` | Alloggiati Web filing succeeded |
| `schedina.rejected` | Alloggiati Web rejected — manual fix needed |
| `tourist-tax.computed` | A `TouristTaxLedger` row was created or updated |
| `istat.draft.ready` | Monthly ISTAT draft awaiting review |
| `istat.submitted` | ISTAT report submitted |
| `cleaning.completed` | A cleaning task was marked complete |
| `message.received` | An inbound guest message arrived |
| `payment.succeeded` | Stripe payment cleared |
| `payment.failed` | Stripe payment failed |

## Subscribe

```bash
curl -X POST http://localhost:3000/api/v1/webhooks \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/hooks/ospite",
    "events": ["booking.confirmed", "schedina.rejected", "payment.failed"],
    "description": "Internal alerting"
  }'
```

Response includes the `secret` used to sign deliveries:

```json
{
  "id": "whk_01HXYZ",
  "secret": "whsec_a4f...",
  "events": ["..."],
  "url": "https://example.com/hooks/ospite"
}
```

## Verify signatures

Each delivery includes:

```text
X-Ospite-Signature: t=1734023400,v1=2ce8...
X-Ospite-Event:     booking.confirmed
X-Ospite-Delivery:  whd_01HXYZ
```

The signature is `HMAC_SHA256(secret, "{t}.{rawBody}")`. Verify within 5 minutes of `t` to prevent replay:

```typescript
import crypto from "node:crypto";

export function verify(rawBody: string, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(",").map(p => p.split("=")));
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${parts.t}.${rawBody}`)
    .digest("hex");
  const ok = crypto.timingSafeEqual(Buffer.from(parts.v1), Buffer.from(expected));
  const fresh = Math.abs(Date.now() / 1000 - Number(parts.t)) < 300;
  return ok && fresh;
}
```

## Payload shape

```json
{
  "id": "whd_01HXYZ",
  "event": "booking.confirmed",
  "createdAt": "2025-08-12T09:01:23Z",
  "tenantId": "tnt_01HXYZ",
  "data": {
    "booking": { "id": "bkg_01HXYZ", "status": "CONFIRMED", "checkIn": "2025-08-12", "..." },
    "property": { "id": "prp_01HXYZ", "name": "Casa Anna" }
  }
}
```

## Retries

Failed deliveries (non-2xx response, timeout > 10s, network error) retry with exponential backoff:

```text
1m → 5m → 30m → 2h → 12h → 24h → 72h
```

After 7 failed attempts the delivery is moved to dead-letter and surfaced on `/dashboard/developers/webhooks` for manual replay.

## Replay

```bash
curl -X POST http://localhost:3000/api/v1/webhooks/deliveries/whd_01HXYZ/replay \
  -H "Authorization: Bearer $KEY"
```

Useful when fixing a bug in your handler.
