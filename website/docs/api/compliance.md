---
title: Compliance API
sidebar_position: 5
description: Programmatic endpoints for Alloggiati Web, CIN, tassa di soggiorno and ISTAT.
---

# Compliance API

## Alloggiati Web

### `POST /api/v1/compliance/alloggiati/file`

```bash
curl -X POST http://localhost:3000/api/v1/compliance/alloggiati/file \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d '{ "bookingId": "bkg_01HXYZ" }'
```

Returns the generated XML and the Questura receipt:

```json
{
  "schedinaId": "sch_01HXYZ",
  "xml": "<Schedina>...</Schedina>",
  "filedAt": "2025-08-12T16:30:00Z",
  "receiptId": "QST-2025-08-XYZ",
  "status": "FILED"
}
```

### `GET /api/v1/compliance/alloggiati/schedine`

```bash
curl "http://localhost:3000/api/v1/compliance/alloggiati/schedine?status=PENDING" \
  -H "Authorization: Bearer $KEY"
```

### `POST /api/v1/compliance/alloggiati/retry/{schedinaId}`

Retry a previously rejected schedina after correcting the booking data.

## CIN

### `PATCH /api/v1/properties/{id}` with `cin`

CIN management piggybacks on the property endpoint — see [Properties](./properties).

### `GET /api/v1/properties/{id}/cin-display.pdf`

Render the in-unit display PDF.

## Tassa di soggiorno

### `GET /api/v1/compliance/tourist-tax/preview`

Preview a calculation without persisting.

```bash
curl "http://localhost:3000/api/v1/compliance/tourist-tax/preview?bookingId=bkg_01HXYZ" \
  -H "Authorization: Bearer $KEY"
```

### `GET /api/v1/compliance/tourist-tax/export`

```bash
curl "http://localhost:3000/api/v1/compliance/tourist-tax/export?municipality=Bertinoro&from=2025-04-01&to=2025-06-30&format=csv" \
  -H "Authorization: Bearer $KEY" \
  --output bertinoro-q2-2025.csv
```

`format` may be `csv` or `xml`.

## ISTAT

### `POST /api/v1/compliance/istat/generate`

```bash
curl -X POST http://localhost:3000/api/v1/compliance/istat/generate \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d '{ "propertyId": "prp_01HXYZ", "month": "2025-08" }'
```

### `POST /api/v1/compliance/istat/submit`

```bash
curl -X POST http://localhost:3000/api/v1/compliance/istat/submit \
  -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" \
  -d '{ "draftId": "ist_01HXYZ" }'
```

### `GET /api/v1/compliance/istat/reports`

```bash
curl "http://localhost:3000/api/v1/compliance/istat/reports?propertyId=prp_01HXYZ&year=2025" \
  -H "Authorization: Bearer $KEY"
```

## Compliance posture (cross-cutting)

### `GET /api/v1/compliance/posture/{bookingId}`

The exact response shape used by the dashboard's compliance widget:

```json
{
  "schedinaFiled": true,
  "schedinaDueAt": "2025-08-13T14:00:00Z",
  "touristTaxComputed": 24.00,
  "touristTaxCollected": 0.00,
  "istatIncluded": false,
  "safetyChecklistComplete": true,
  "maxDaysRemaining": 273,
  "blockers": [],
  "warnings": ["tax_not_collected"]
}
```
