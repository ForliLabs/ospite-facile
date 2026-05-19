---
title: API Overview
sidebar_position: 1
description: REST conventions, authentication, errors, pagination and rate limits for the Ospite Facile API.
---

# API Overview

Ospite Facile exposes a typed REST API at `/api/v1`. Every feature available in the dashboard is also available here.

## Base URL

```text
https://your-domain.tld/api/v1
```

In local development that's `http://localhost:3000/api/v1`.

## Authentication

Two mechanisms are supported:

1. **API keys** (`Authorization: Bearer ofk_…`) — for server-to-server.
2. **Session cookies** (`ospite_session=…`) — for dashboard / first-party calls.

Create an API key:

```bash
curl -X POST http://localhost:3000/api/v1/keys \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "name": "Accounting export script", "scopes": ["read:bookings", "read:billing"] }'
```

The response contains the only copy of the secret — store it safely.

```json
{
  "id": "key_01HXYZ",
  "secret": "ofk_live_abc123def456...",
  "scopes": ["read:bookings", "read:billing"],
  "createdAt": "2025-08-12T09:01:23Z"
}
```

Use it on every request:

```bash
curl http://localhost:3000/api/v1/bookings \
  -H "Authorization: Bearer ofk_live_abc123def456..."
```

## Scopes

| Scope | Allows |
|---|---|
| `read:bookings` | List and read bookings, guests, schedine |
| `write:bookings` | Create / update bookings, transition status |
| `read:properties` | List and read properties + listings |
| `write:properties` | Create / update properties + listings |
| `read:compliance` | Read schedine, tax ledger, ISTAT reports |
| `write:compliance` | File schedine, submit ISTAT |
| `read:billing` | Read invoices, subscription state |
| `read:webhooks` | List webhook subscriptions + deliveries |
| `write:webhooks` | Manage webhooks |
| `admin` | Full access (use sparingly) |

## Response shape

Successful responses are bare resources or `{ "data": [...] }` for collections:

```json
{
  "data": [{ "id": "bkg_01HXYZ", ... }],
  "pagination": { "cursor": "eyJpZCI6...", "hasMore": true, "count": 50 }
}
```

Errors are uniform:

```json
{
  "error": {
    "code": "validation_error",
    "message": "checkOut must be after checkIn",
    "field": "checkOut",
    "requestId": "req_01HXYZ"
  }
}
```

| HTTP | Code family | Meaning |
|---|---|---|
| 400 | `validation_error` | Input failed a schema check |
| 401 | `unauthenticated` | Missing or invalid credentials |
| 403 | `forbidden` | Authenticated but lacks scope |
| 404 | `not_found` | Resource doesn't exist (in your tenant) |
| 409 | `conflict` | State conflict (e.g., dates overlap) |
| 422 | `business_rule` | Domain rule violation |
| 429 | `rate_limited` | Slow down (`Retry-After` header) |
| 5xx | `internal` | Our problem; `requestId` for support |

## Pagination

Collection endpoints return cursors. Pass `?cursor=…&limit=…` to page.

```bash
curl "http://localhost:3000/api/v1/bookings?limit=50&cursor=eyJpZCI6Ii4uLi4ifQ" \
  -H "Authorization: Bearer $KEY"
```

Default `limit` is 50, max 200.

## Rate limits

| Tier | Requests / minute | Burst |
|---|---|---|
| Starter | 60 | 120 |
| Host | 300 | 600 |
| Professional | 1,200 | 2,400 |
| Agency | 6,000 | 12,000 |

Limits are per API key. Responses include:

```text
X-RateLimit-Limit: 300
X-RateLimit-Remaining: 287
X-RateLimit-Reset: 1734023400
```

## Idempotency

Mutating endpoints accept an `Idempotency-Key` header (`uuid-v4` recommended). Repeated requests with the same key return the same response without re-running the operation — safe for retries.

```bash
curl -X POST http://localhost:3000/api/v1/bookings \
  -H "Authorization: Bearer $KEY" \
  -H "Idempotency-Key: 9b7c2e3a-..." \
  -d '{ ... }'
```

## OpenAPI

The full spec is served at:

```text
GET /api/v1/openapi.json
```

It powers an interactive playground at `/dashboard/developers/api-explorer` and works with Postman, Insomnia, Hoppscotch and codegen tools.
