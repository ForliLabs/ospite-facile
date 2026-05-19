---
title: Alloggiati Web
sidebar_position: 2
description: Automatically file guest registrations with the Italian Polizia di Stato within the 24-hour legal deadline.
---

# Alloggiati Web

The Polizia di Stato requires every short-term rental host to report each guest within **24 hours of check-in** via the [Alloggiati Web](https://alloggiatiweb.poliziadistato.it) portal. The portal has no public API, no usable bulk interface, and a UI from another decade. Ospite Facile automates filing end-to-end.

## How it works

```mermaid
sequenceDiagram
  participant LC as Lifecycle
  participant Q as Job queue
  participant A as alloggiati.ts
  participant P as Questura

  LC->>Q: schedina.file due at checkIn + 0
  Q->>A: render XML schedina
  A->>A: validate against XSD
  A->>P: HTTPS POST (client cert TLS)
  P-->>A: receipt ID + status
  A->>DB: persist receipt + status
  A->>Notif: alert on rejection
```

## Configure credentials

You need a Questura-issued account: `username`, `password`, and the **WS Key** for the SOAP endpoint. Issued at registration with your local Questura.

```bash
# .env
ALLOGGIATI_USERNAME=ABC12345
ALLOGGIATI_PASSWORD=your-portal-password
ALLOGGIATI_WSKEY=xxxxxxxxxxxxxxxxxxxx
ALLOGGIATI_API_URL=https://alloggiatiweb.poliziadistato.it/service/Service.asmx
```

Test the connection:

```bash
curl -X POST http://localhost:3000/api/compliance/alloggiati/test \
  -H "Cookie: ospite_session=$SESSION"
```

A successful response includes the token expiration timestamp.

## File a schedina manually

Filings are automatic on `booking.checkedIn`, but you can trigger one explicitly:

```bash
curl -X POST http://localhost:3000/api/compliance/alloggiati/file \
  -H "Content-Type: application/json" \
  -H "Cookie: ospite_session=$SESSION" \
  -d '{ "bookingId": "bkg_01HXYZ" }'
```

The response includes the generated XML and the Questura receipt. The receipt is the legal proof of compliance — keep it.

## What's in a schedina

Each guest produces one record:

```xml
<Schedina>
  <TipoAlloggiato>16</TipoAlloggiato>      <!-- single guest -->
  <DataArrivo>12/08/2025</DataArrivo>
  <NumeroGiorniPermanenza>6</NumeroGiorniPermanenza>
  <Cognome>MÜLLER</Cognome>
  <Nome>ANNA</Nome>
  <Sesso>F</Sesso>
  <DataNascita>15/03/1985</DataNascita>
  <ComuneNascita>999</ComuneNascita>       <!-- foreign -->
  <ProvinciaNascita>EE</ProvinciaNascita>
  <StatoNascita>100000100</StatoNascita>   <!-- Germany -->
  <Cittadinanza>100000100</Cittadinanza>
  <TipoDocumento>PASSP</TipoDocumento>
  <NumeroDocumento>C4XXXXXX</NumeroDocumento>
  <LuogoRilascioDocumento>100000100</LuogoRilascioDocumento>
</Schedina>
```

The generator (`src/lib/alloggiati.ts`) resolves every code — country, place of birth, document type — from ISO inputs the rest of the app uses. Hosts never see these numeric codes.

## Group bookings

When multiple guests check in together, Alloggiati distinguishes:

| Tipo | Meaning |
|---|---|
| `16` | Solo guest |
| `17` | Head of family / group |
| `18` | Family member |
| `19` | Group member |
| `20` | Tour leader |

The booking lifecycle sets `isHead` on one guest per booking; the rest are classified automatically.

## Document capture

Hosts can collect ID documents via the guest portal at `/portal/[token]`. Photos run through the OCR pipeline (`src/lib/document-ocr.ts`) which extracts name, document number and dates, and pre-fills the schedina — the host just confirms.

Document scans are stored in Cloudflare R2, encrypted with `ENCRYPTION_KEY`, and **purged 90 days after checkout** as required by the privacy guarantee. See [GDPR](./gdpr).

## Handling rejections

Common reasons: invalid `Cittadinanza` code, missing `DataNascita`, mismatched document type for nationality. On rejection:

1. The booking is flagged `OPS_ALERT` with the rejection reason translated.
2. The dashboard shows a fix-it form pre-filled with the rejected data.
3. Re-submission is one click; the original failure stays in the audit trail.

You'll never miss the 24-hour deadline if you act on the alert — but if you do, the platform still files (late filings are accepted) and surfaces the lateness in the compliance posture.
