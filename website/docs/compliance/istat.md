---
title: ISTAT C/59 Reporting
sidebar_position: 5
description: Monthly tourism statistics filed automatically with your regional ISTAT office.
---

# ISTAT C/59 Reporting

Regional governments require monthly tourism statistics — the **C/59 form** — from every accredited accommodation. Filing is due by the **5th of the following month**. Emilia-Romagna files via the [Ross1000](https://ross1000.regione.emilia-romagna.it/) portal.

## What gets reported

For each calendar month, per property:

- Arrivals (number of new bookings starting in the month).
- Presences (total guest-nights in the month).
- Bednights broken down by country of residence.
- Average length of stay.

Ospite Facile aggregates this automatically from your bookings.

## How it runs

```mermaid
gantt
  title ISTAT C/59 monthly cycle
  dateFormat YYYY-MM-DD
  section August data
  Bookings happen           :a1, 2025-08-01, 31d
  section Aggregation
  Auto-aggregate            :a2, 2025-09-01, 1d
  Owner review window       :a3, after a2, 3d
  Auto-submit to region     :a4, after a3, 1d
  Receipt persisted         :a5, after a4, 1d
```

A scheduled job runs on the 1st of each month, generates the C/59 dataset for the previous month, and queues it for review. The owner has 72 hours to validate; absent corrections, it auto-submits.

## Trigger a report manually

```bash
curl -X POST http://localhost:3000/api/compliance/istat/generate \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "propertyId": "prp_01HXYZ", "month": "2025-08" }'
```

Returns the structured dataset and a draft ID. Confirm and submit:

```bash
curl -X POST http://localhost:3000/api/compliance/istat/submit \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "draftId": "ist_01HXYZ" }'
```

## Reporting bednights by country

The headline ISTAT requirement is bednights split by country of residence. Ospite Facile uses the country stored on each guest record (which originated from the document used at Alloggiati filing) — no double data entry.

```typescript
import { istatReporting } from "@/lib/istat-reporting";

const summary = await istatReporting.monthlySummary({
  propertyId: "prp_01HXYZ",
  month: "2025-08",
});

// summary.bednightsByCountry = {
//   IT: 12, DE: 18, GB: 6, NL: 9, FR: 3, ...
// }
```

## Configure the regional endpoint

```bash
# .env
ISTAT_REGION=emilia-romagna
ISTAT_API_URL=https://ross1000.regione.emilia-romagna.it/api/v2
ISTAT_API_KEY=ross1000_xxxxxxxxxxxxxxxx
```

Other regions can be configured similarly; the adapter in `src/lib/istat-reporting.ts` normalizes the payload per region.

## Penalties for non-filing

ISTAT enforcement has tightened — fines of €50–€1,500 per missed monthly report are routine in Emilia-Romagna. Set the auto-submit fallback (`ISTAT_AUTO_SUBMIT=true`, default) and the platform never lets you miss one.
