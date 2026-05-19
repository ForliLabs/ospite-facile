---
title: Bookings
sidebar_position: 3
description: List, create, update and transition bookings.
---

# Bookings

## `GET /api/v1/bookings`

```bash
curl "http://localhost:3000/api/v1/bookings?status=CONFIRMED&from=2025-08-01&to=2025-08-31" \
  -H "Authorization: Bearer $KEY"
```

| Query | Description |
|---|---|
| `status` | One or more of `INQUIRY`, `CONFIRMED`, `CHECKED_IN`, `CHECKED_OUT`, `CANCELED` |
| `propertyId` | Filter to one property |
| `channel` | `AIRBNB`, `BOOKING`, `VRBO`, `DIRECT` |
| `from`, `to` | Date range (ISO 8601), matches `checkIn` |
| `cursor`, `limit` | Pagination |

## `GET /api/v1/bookings/{id}`

```bash
curl http://localhost:3000/api/v1/bookings/bkg_01HXYZ \
  -H "Authorization: Bearer $KEY"
```

Returns the full booking with guests, events, schedina status, payment, cleaning tasks.

## `POST /api/v1/bookings`

Create a direct booking. (Channel bookings arrive via sync, not via this endpoint.)

```bash
curl -X POST http://localhost:3000/api/v1/bookings \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 9b7c2e3a-..." \
  -d '{
    "propertyId": "prp_01HXYZ",
    "checkIn":  "2025-08-12",
    "checkOut": "2025-08-18",
    "totalPrice": 612.00,
    "currency": "EUR",
    "guests": [
      { "firstName": "Anna",   "lastName": "Müller", "birthDate": "1985-03-15", "country": "DE", "documentType": "PASSPORT", "documentId": "C4XXXXXX", "isHead": true },
      { "firstName": "Markus", "lastName": "Müller", "birthDate": "1983-09-01", "country": "DE" }
    ]
  }'
```

## `PATCH /api/v1/bookings/{id}`

Update mutable fields (dates, price, guests). Status changes go through the transition endpoint below.

```bash
curl -X PATCH http://localhost:3000/api/v1/bookings/bkg_01HXYZ \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d '{ "checkOut": "2025-08-19", "totalPrice": 714.00 }'
```

The lifecycle re-emits `booking.updated`, which rebases tax computation and reschedules comms.

## `POST /api/v1/bookings/{id}/transition`

```bash
curl -X POST http://localhost:3000/api/v1/bookings/bkg_01HXYZ/transition \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d '{ "to": "CHECKED_IN", "reason": "first_unlock" }'
```

Illegal transitions return `422 business_rule` with the allowed targets in the error payload.

## `GET /api/v1/bookings/{id}/events`

Returns the chronological `BookingEvent` log.

```json
{
  "data": [
    { "id": "bev_01", "from": null,       "to": "INQUIRY",     "actor": "direct-site",     "at": "..." },
    { "id": "bev_02", "from": "INQUIRY",  "to": "CONFIRMED",   "actor": "stripe-webhook",  "at": "..." },
    { "id": "bev_03", "from": "CONFIRMED","to": "CHECKED_IN",  "actor": "smartlock:nuki",  "at": "..." }
  ]
}
```
