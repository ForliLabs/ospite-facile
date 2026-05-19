---
title: CIN — Codice Identificativo Nazionale
sidebar_position: 3
description: Obtain, store and display the national identifier required on every Italian short-term rental listing.
---

# CIN — Codice Identificativo Nazionale

Italy's 2024 short-term rental law (Decree 145/2023) requires every rental property to have a **CIN** — a national identifier issued by the Ministry of Tourism. The CIN must appear on every listing on every channel, plus inside the unit itself. Penalties for non-display run €500–€8,000.

## What Ospite Facile does

- Stores the CIN on the `Property` record.
- Validates the format (`IT` + 10 digits + check char).
- **Automatically injects it** into your direct booking site footer.
- Reminds you to add it to Airbnb / Booking.com listings (channels don't yet accept it via API).
- Renders a printable in-unit display PDF.

## Add a CIN

```bash
curl -X PATCH http://localhost:3000/api/properties/prp_01HXYZ \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "cin": "IT0123456789X" }'
```

The validator runs server-side and rejects malformed codes immediately.

## How to obtain a CIN

(For reference — Ospite Facile cannot apply on your behalf, but the dashboard links you through.)

1. Sign in to the [BDSR portal](https://bdsr.ministeroturismo.gov.it) with SPID or CIE.
2. Register the property: address, cadastral data (`dati catastali`), max guests.
3. Confirm details inherited from the Catasto.
4. Download the CIN PDF — copy the code into Ospite Facile.

The process is free and takes about 15 minutes per property.

## In-unit display

The law also requires the CIN to be **visibly displayed inside the unit**. Generate a print-ready PDF:

```bash
curl -X GET "http://localhost:3000/api/properties/prp_01HXYZ/cin-display.pdf" \
  -H "Cookie: ospite_session=$SESSION" \
  --output cin-display.pdf
```

The PDF is A4, multilingual (IT / EN / DE / FR), and includes emergency numbers (118, 115, 113, 112) — covering both the CIN requirement and Emilia-Romagna's safety information mandate in one page.

## Channel propagation

| Channel | CIN field | How Ospite Facile helps |
|---|---|---|
| **Direct site** | Footer | Auto-injected |
| **Airbnb** | "Registration number" | Reminder + copy-button in dashboard |
| **Booking.com** | "Registration ID" | Reminder + copy-button in dashboard |
| **VRBO** | "Government ID" | Reminder + copy-button in dashboard |

When channels expose CIN fields via API, Ospite Facile will push automatically — work tracked in the [roadmap](../roadmap).
