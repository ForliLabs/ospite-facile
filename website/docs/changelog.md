---
title: Changelog
sidebar_position: 94
description: Notable changes per release. Ospite Facile follows semantic versioning.
---

# Changelog

Ospite Facile follows [Semantic Versioning](https://semver.org). Pre-1.0 minor versions may include breaking changes, called out explicitly below.

The canonical changelog is maintained in [`CHANGELOG.md`](https://github.com/ForliLabs/ospite-facile/blob/main/CHANGELOG.md) at the repository root. This page mirrors it.

## Versioning strategy

| Version segment | When it changes |
|---|---|
| Major (1.X.Y) | Breaking API or schema changes |
| Minor (X.1.Y) | New features, backwards-compatible |
| Patch (X.Y.1) | Bug fixes, doc updates, internal refactors |

Migration notes accompany every breaking change.

---

## 0.5.0 — *unreleased*

### Added
- Webhook signature verification helper exported from `@ospite/sdk`.
- ISTAT bednights-by-country breakdown in `/api/v1/compliance/istat/reports`.
- Pricing simulator endpoint `POST /api/v1/pricing/simulate`.

### Changed
- `BookingStatus` enum gained explicit `INQUIRY` state. Existing rows are migrated by the included Prisma migration.

### Fixed
- iCal sync no longer drops the last booking of a long calendar in Booking.com feeds &gt; 4 KB.

---

## 0.4.0 — 2025-05-15

### Added
- Direct booking site at `/book/[slug]` with Stripe Checkout, multilingual storefront, CIN footer.
- Cleaner portal at `/cleaner` with photo verification + OCR inventory counts.
- Initial Bertinoro, Forlì, Cesena, Rimini, Cervia, Ravenna tax rules.

### Changed
- **Breaking**: `Property.cin` is now `String?` (was untyped JSON). Migration prefills from the legacy field.

### Fixed
- Multi-tenant Prisma wrapper now blocks `findFirst` cross-tenant reads (was only filtering `findMany`).

---

## 0.3.0 — 2025-04-01

### Added
- AI concierge (OpenAI + Anthropic providers).
- Smart-lock orchestration: Nuki, Yale, TTLock.
- Public REST API at `/api/v1` with API keys, rate limits, OpenAPI spec.
- Webhook system with HMAC signatures and dead-letter replay.

### Compliance
- Alloggiati Web filing went GA.
- ISTAT C/59 generation + auto-submission with 72h review window.

---

## 0.2.0 — 2025-02-20

### Added
- Multi-channel iCal sync (Airbnb, Booking.com, VRBO).
- Booking lifecycle state machine with auditable `BookingEvent` log.
- GDPR export + delete endpoints.
- Internationalization: IT / EN / DE / FR.

---

## 0.1.0 — 2025-01-10

### Added
- Initial public release.
- Auth, sessions, multi-tenant scaffolding.
- Property + booking CRUD.
- Stripe subscription billing (Starter / Host / Professional plans).
