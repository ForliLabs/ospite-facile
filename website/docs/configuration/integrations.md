---
title: Integrations
sidebar_position: 3
description: External services Ospite Facile integrates with and how to enable each one.
---

# Integrations

Every external dependency is **optional** at the platform level. Disable any integration by leaving its env keys unset; the dashboard surfaces a "not configured" state instead of breaking.

## Matrix

| Integration | Purpose | Required for | Provider |
|---|---|---|---|
| Stripe | Payments + subscriptions | Direct booking checkout, billing | Stripe |
| Resend | Transactional email | Guest comms, password resets | Resend |
| Twilio | SMS / WhatsApp | Guest comms | Twilio |
| Cloudflare R2 | Document storage | Document scans | Cloudflare |
| Upstash Redis | Distributed cache + locks | Multi-worker deploys | Upstash |
| OpenAI / Anthropic | AI concierge | AI replies | OpenAI / Anthropic |
| Google Vision | OCR fallback | Document OCR | Google Cloud |
| Alloggiati Web | Police filing | Italian compliance | Polizia di Stato |
| ISTAT regional | Tourism stats | Italian compliance | Region |
| Sentry | Error tracking | Production observability | Sentry |
| Axiom | Structured logs | Production observability | Axiom |
| Slack | Alert notifications | On-call alerting | Slack |
| Nuki / Yale / TTLock | Smart locks | Self check-in | Vendor |

## The integration bus

All outbound integration calls flow through `src/lib/integration-bus.ts`. The bus provides:

- **Retries with exponential backoff** — configurable per integration.
- **Dead-letter queue** — failed messages surface on `/dashboard/developers/integrations`.
- **Circuit breaker** — when a provider is down, the bus stops retrying and degrades gracefully.
- **Per-tenant rate limits** — to respect downstream provider quotas.

```typescript
import { integrationBus } from "@/lib/integration-bus";

await integrationBus.send("twilio.whatsapp", {
  to: "+39320...",
  body: "Hi Anna, your check-in code is 4827.",
}, {
  retries: 5,
  timeoutMs: 10_000,
});
```

## Adding a new integration

1. Create `src/lib/integrations/<name>.ts` exporting an `adapter` matching the `IntegrationAdapter` interface.
2. Register it in `src/lib/integration-bus.ts`.
3. Add env variables in `src/lib/config.ts` with safe defaults.
4. Add a test in `__tests__/integrations/<name>.test.ts` mocking the network.
5. Document it on this page.

The adapter contract is intentionally tiny — three methods (`healthCheck`, `send`, `receive`) — so wiring a new provider takes an afternoon, not a sprint.
