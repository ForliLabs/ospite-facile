---
title: Connect Airbnb & Booking.com
sidebar_position: 1
description: Sync calendars and bookings from Airbnb and Booking.com via iCal in under ten minutes.
---

# Connect Airbnb &amp; Booking.com

The fastest way to bring an existing listing into Ospite Facile is iCal — no API approvals, no waiting list. Two-way sync, conflict detection, and automatic booking import all flow from there.

## What you'll need

- Your Airbnb and/or Booking.com account credentials.
- The Ospite Facile property already created (Dashboard → Properties → New).
- 10 minutes.

## Step 1 — Export your iCal URLs

### Airbnb

1. Sign in to Airbnb.
2. Go to **Listings → [Your listing] → Calendar → Availability → Sync calendars**.
3. Click **Export calendar** and copy the URL. It looks like `https://www.airbnb.com/calendar/ical/12345.ics?s=xxxxx`.

### Booking.com

1. Sign in to the Booking.com **Extranet**.
2. Go to **Rates &amp; Availability → Sync calendars → Export calendar**.
3. Copy the link, e.g. `https://admin.booking.com/hotel/hoteladmin/ical.html?t=...`.

## Step 2 — Register the URLs in Ospite Facile

In the dashboard, open **Properties → [Your property] → Channels** and click **Add channel**.

Or do it via the API:

```bash
curl -X POST http://localhost:3000/api/listings \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{
    "propertyId": "prp_01HXYZ",
    "channel": "AIRBNB",
    "icalUrl": "https://www.airbnb.com/calendar/ical/12345.ics?s=xxxxx"
  }'
```

Repeat for Booking.com with `"channel": "BOOKING"`.

## Step 3 — Push your Ospite Facile calendar back to the channels

Ospite Facile exposes a per-property iCal feed so external platforms can see bookings made elsewhere.

```text
https://your-domain.tld/api/ical/export/prp_01HXYZ.ics
```

Paste this URL into the Airbnb and Booking.com import fields:

- Airbnb: **Calendar → Sync calendars → Import calendar**.
- Booking.com: **Sync calendars → Import calendar**.

Both platforms poll every 1–4 hours; Ospite Facile polls *them* every 15 minutes by default.

## Step 4 — Verify the sync

```bash
# Trigger an immediate pull
curl -X POST http://localhost:3000/api/sync/ical \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "propertyId": "prp_01HXYZ" }'
```

You should see a JSON response with `imported`, `updated`, and `conflicts` counts. Any conflicts are also surfaced in the dashboard under **Calendar → Conflicts**.

## How conflict detection works

When two channels return overlapping reservations, the calendar engine in `src/lib/ical.ts`:

1. **Locks** the offending dates so no new direct bookings can land there.
2. **Notifies** the owner via the configured channel (email by default).
3. **Suggests** a resolution — usually keeping the booking with the earlier `createdAt`.

```mermaid
sequenceDiagram
  participant A as Airbnb iCal
  participant B as Booking.com iCal
  participant S as ical.ts
  participant DB as Bookings
  participant N as Notifications

  A->>S: pull next 365 days
  B->>S: pull next 365 days
  S->>S: diff against current DB
  S->>DB: upsert new bookings
  S->>S: detect overlap
  S->>N: alert owner of conflict
```

## When to upgrade to API sync

iCal is reliable but coarse — it carries dates and an opaque booking id, not pricing or guest details. Upgrade to API sync when you need:

- Real-time updates (seconds, not minutes).
- Two-way price + availability sync.
- Guest contact details directly from the channel.

API sync requires applying for Airbnb's API partner program (Ospite Facile already has the integration scaffolded in `src/lib/integration-bus.ts`). For Booking.com, you need a Connectivity Partner agreement.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| 0 imports | Wrong iCal URL or private cal | Re-copy from the channel, check the URL ends in `.ics` |
| Bookings appear without guest names | iCal limitation | Expected — guest names come from the channel inbox or API |
| Duplicate bookings | Same booking on both channels | Conflict detection auto-flags; resolve in **Calendar → Conflicts** |
| Sync hasn't run | Job engine stopped | Check `/admin/jobs` and restart the worker |

See [Troubleshooting](../troubleshooting) for more.
