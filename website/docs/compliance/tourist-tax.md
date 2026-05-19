---
title: Tassa di Soggiorno
sidebar_position: 4
description: Compute, collect and remit tourist tax across every Italian municipality where you operate.
---

# Tassa di Soggiorno (Tourist Tax)

Every Italian municipality sets its own tourist tax — rates, exemptions, caps, and remittance schedules differ comune by comune. Ospite Facile computes the right amount per booking and produces the remittance reports your accountant needs.

## The data model

```mermaid
graph LR
  Booking --> Calc[tax-calculator.ts]
  Municipality --> Calc
  Calc --> Ledger[TouristTaxLedger]
  Ledger --> Report[Quarterly remittance]
```

A `TouristTaxLedger` row is created when a booking enters `CONFIRMED` and finalized at `CHECKED_OUT` (in case of length-of-stay changes).

## How a calculation works

Example: a 6-night stay in Bertinoro, peak season, two adults and one 13-year-old.

```typescript
import { taxCalculator } from "@/lib/tax-calculator";

const result = await taxCalculator.compute({
  municipality: "Bertinoro",
  checkIn:  "2025-08-12",
  checkOut: "2025-08-18",
  guests: [
    { firstName: "Anna",   birthDate: "1985-03-15" },
    { firstName: "Markus", birthDate: "1983-09-01" },
    { firstName: "Felix",  birthDate: "2012-04-20" },
  ],
});

// result = {
//   currency: "EUR",
//   ratePerPersonPerNight: 2.00,
//   nights: 6,
//   chargeableGuests: 2,        // child under 14 exempt
//   total: 24.00,
//   breakdown: [...],
//   ruleVersion: "bertinoro:2025-04-01"
// }
```

Common Romagna comuni shipped out of the box:

| Comune | Rate | Cap | Notes |
|---|---|---|---|
| Forlì | €2.50 / pp / night | 7 nights | under 14 exempt |
| Cesena | €1.50–€2.50 | 5 nights | by accommodation category |
| Bertinoro | €1.00 off-season · €2.00 peak | 7 nights | under 14 exempt |
| Rimini | €1.00–€5.00 | 7 nights | by star rating |
| Cervia | €0.50–€2.50 | 5 nights | seasonal |
| Ravenna | €1.50–€3.00 | 5 nights | under 14 exempt |

Need a new comune? Add it in `src/lib/data/municipalities.ts` or POST it via the admin API.

## Collect from the guest

For direct bookings, the tax is added to the Stripe Checkout total automatically with a separate line item — guests see exactly what they're paying.

For channel bookings, you collect on arrival (cash, POS, or a Stripe link generated from the booking). The dashboard generates a per-booking receipt in IT / EN / DE / FR.

## Remit quarterly

Most comuni require quarterly bank transfers + a CSV/XML report. Export with:

```bash
curl -X GET "http://localhost:3000/api/compliance/tourist-tax/export?municipality=Bertinoro&from=2025-04-01&to=2025-06-30" \
  -H "Cookie: ospite_session=$SESSION" \
  --output bertinoro-q2-2025.csv
```

The export matches the schema each municipality publishes (or, where they don't, a generic schema Italian commercialisti recognize).

## Exemption tracking

Beyond age-based exemptions, hosts can flag individual guests:

```bash
curl -X PATCH http://localhost:3000/api/guests/gst_01HXYZ \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "taxExemption": "BUSINESS_TRAVELER", "exemptionEvidence": "doc_01HXYZ" }'
```

Evidence documents (e.g., business travel attestation) are stored encrypted and surfaced if a comune audit ever asks.
