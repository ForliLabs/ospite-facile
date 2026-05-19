---
title: Dynamic Pricing
sidebar_position: 4
description: Configure the pricing engine to react to season, lead time, occupancy and local Romagna events.
---

# Dynamic Pricing

A static price leaves money on the table during the Bertinoro wine festival weekend and prices you out in low-season November. The pricing engine in `src/lib/pricing-engine.ts` applies layered rules to compute every nightly rate.

## The rule cascade

```mermaid
graph LR
  Base[Base Rate] --> Season[Seasonal Multipliers]
  Season --> Day[Day-of-Week Multipliers]
  Day --> Lead[Lead-Time Curves]
  Lead --> Occ[Occupancy-Based Surge]
  Occ --> Event[Local Event Boosts]
  Event --> Floor[Min / Max Floors]
  Floor --> Final[Final Nightly Rate]
```

Each layer multiplies (or clamps) the running rate. The output is logged on the booking so revenue reports can attribute lift to specific rules.

## Define rules

```bash
curl -X POST http://localhost:3000/api/pricing/rules \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{
    "propertyId": "prp_01HXYZ",
    "baseRate": 95.00,
    "currency": "EUR",
    "minRate": 70.00,
    "maxRate": 280.00,
    "rules": [
      { "type": "season", "from": "06-15", "to": "09-15", "multiplier": 1.6 },
      { "type": "season", "from": "11-01", "to": "02-28", "multiplier": 0.75 },
      { "type": "dayOfWeek", "days": ["FRI", "SAT"], "multiplier": 1.25 },
      { "type": "leadTime", "withinDays": 3, "multiplier": 0.9 },
      { "type": "leadTime", "withinDays": 60, "fartherThanDays": 30, "multiplier": 1.1 },
      { "type": "occupancySurge", "thresholdPercent": 70, "multiplier": 1.15 }
    ]
  }'
```

## Event boosts

The engine ships with a hand-curated Romagna events dataset (`src/lib/data/romagna-events.json`). Examples:

| Event | Window | Default boost |
|---|---|---|
| Bertinoro Wine Festival | early September | ×1.35 |
| Cesena Notte Rosa | early July | ×1.40 |
| Rimini Wellness | late May | ×1.30 |
| Comacchio Sagra dell'Anguilla | late September | ×1.20 |

Boosts apply to properties within a configurable radius. Add custom events:

```bash
curl -X POST http://localhost:3000/api/pricing/events \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{
    "name": "Festa della Vendemmia",
    "from": "2025-09-12",
    "to": "2025-09-14",
    "municipality": "Bertinoro",
    "radiusKm": 8,
    "multiplier": 1.25
  }'
```

## What-if scenarios

The `/dashboard/pricing/simulator` page lets you preview the impact of a rule before publishing — compare 90-day revenue forecasts side-by-side.

Programmatically:

```bash
curl -X POST http://localhost:3000/api/pricing/simulate \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{
    "propertyId": "prp_01HXYZ",
    "from": "2025-06-01",
    "to": "2025-09-30",
    "candidate": { "occupancySurge": { "thresholdPercent": 60, "multiplier": 1.2 } }
  }'
```

Response includes `baselineRevenue`, `candidateRevenue`, and a day-by-day diff.

## Pushing prices to channels

Once published, rates push automatically:

- **Direct site** — instant.
- **Airbnb / Booking.com via API** — within seconds (if API sync enabled).
- **iCal-only channels** — pull-based; expect 1–4h propagation.

A safety net floors prices at `minRate` so a bug never lets a €280 villa sell for €7.
