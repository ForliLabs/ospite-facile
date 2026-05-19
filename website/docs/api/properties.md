---
title: Properties
sidebar_position: 4
description: Manage properties, listings, channels and the direct booking site.
---

# Properties

## `GET /api/v1/properties`

```bash
curl http://localhost:3000/api/v1/properties \
  -H "Authorization: Bearer $KEY"
```

## `POST /api/v1/properties`

```bash
curl -X POST http://localhost:3000/api/v1/properties \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Casa Anna",
    "municipality": "Bertinoro",
    "address": "Via del Borgo 12, 47032 Bertinoro FC",
    "maxOccupancy": 4,
    "bedrooms": 2,
    "bathrooms": 1,
    "amenities": ["wifi", "ac", "kitchen", "washingMachine", "freeParking"]
  }'
```

## `PATCH /api/v1/properties/{id}`

```bash
curl -X PATCH http://localhost:3000/api/v1/properties/prp_01HXYZ \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d '{ "cin": "IT0123456789X" }'
```

## `POST /api/v1/properties/{id}/listings`

Attach a new channel.

```bash
curl -X POST http://localhost:3000/api/v1/properties/prp_01HXYZ/listings \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "channel": "AIRBNB",
    "externalId": "12345",
    "icalUrl": "https://www.airbnb.com/calendar/ical/12345.ics?s=xxxxx"
  }'
```

## `POST /api/v1/properties/{id}/sync`

Force an immediate iCal pull for all attached listings.

## `GET /api/v1/properties/{id}/availability`

```bash
curl "http://localhost:3000/api/v1/properties/prp_01HXYZ/availability?from=2025-08-01&to=2025-08-31" \
  -H "Authorization: Bearer $KEY"
```

Returns a day-by-day availability map merged across all channels.
