---
title: Environment Variables
sidebar_position: 1
description: Every environment variable Ospite Facile reads, grouped by concern.
---

# Environment Variables

Ospite Facile reads configuration exclusively from environment variables. The full reference list lives in [`.env.example`](https://github.com/ForliLabs/ospite-facile/blob/main/.env.example).

## Required (always)

| Variable | Description |
|---|---|
| `DATABASE_URL` | Prisma datasource URL. `file:./dev.db` for local SQLite. |
| `SESSION_SECRET` | 32+ byte secret for signing session cookies. |
| `CSRF_SECRET` | 32+ byte secret for CSRF tokens. |
| `ENCRYPTION_KEY` | 32-byte hex key for column-level PII encryption. |

Generate all three secrets with `openssl rand -hex 32`.

## Database (production)

| Variable | Description |
|---|---|
| `TURSO_DATABASE_URL` | libSQL connection string for Turso. |
| `TURSO_AUTH_TOKEN` | Service token. |

When both are set, Ospite Facile uses Turso; otherwise it falls back to the local SQLite file.

## Public app

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Canonical dashboard URL (e.g. `https://app.ospitefacile.it`). |
| `NEXT_PUBLIC_DIRECT_SITE_HOST` | Hostname for direct booking pages. |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Support address shown in UI. |

## Billing — Stripe

| Variable | Description |
|---|---|
| `STRIPE_SECRET_KEY` | `sk_live_…` or `sk_test_…` |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for `/api/billing/webhook` |
| `STRIPE_PRICE_STARTER` | Stripe price ID for the €19 plan |
| `STRIPE_PRICE_HOST` | …€39 plan |
| `STRIPE_PRICE_PROFESSIONAL` | …€79 plan |
| `STRIPE_PRICE_AGENCY_PROPERTY` | …€5/property metered plan |

## Email — Resend

| Variable | Description |
|---|---|
| `RESEND_API_KEY` | `re_…` |
| `RESEND_FROM_EMAIL` | Verified sender, e.g. `hello@ospitefacile.it` |

## SMS / WhatsApp — Twilio

| Variable | Description |
|---|---|
| `TWILIO_ACCOUNT_SID` | `AC…` |
| `TWILIO_AUTH_TOKEN` | `…` |
| `TWILIO_FROM_SMS` | Provisioned SMS number |
| `TWILIO_FROM_WHATSAPP` | Provisioned WhatsApp number |

## AI

| Variable | Description |
|---|---|
| `AI_PROVIDER` | `openai` or `anthropic` |
| `OPENAI_API_KEY` | If provider is `openai` |
| `ANTHROPIC_API_KEY` | If provider is `anthropic` |
| `AI_MODEL` | Provider-specific model name |

## Storage — Cloudflare R2

| Variable | Description |
|---|---|
| `R2_ACCOUNT_ID` | Cloudflare account id |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | S3-compatible credentials |
| `R2_BUCKET` | Bucket name |
| `R2_PUBLIC_BASE_URL` | Public CDN base for non-sensitive assets |

## Cache — Upstash Redis

| Variable | Description |
|---|---|
| `REDIS_URL` | Upstash Redis URL |
| `REDIS_TOKEN` | Auth token |

## Compliance integrations

### Alloggiati Web

| Variable | Description |
|---|---|
| `ALLOGGIATI_USERNAME` | Questura username |
| `ALLOGGIATI_PASSWORD` | Questura password |
| `ALLOGGIATI_WSKEY` | SOAP key |
| `ALLOGGIATI_API_URL` | `https://alloggiatiweb.poliziadistato.it/service/Service.asmx` |

### ISTAT regional

| Variable | Description |
|---|---|
| `ISTAT_REGION` | e.g. `emilia-romagna` |
| `ISTAT_API_URL` | Region-specific endpoint |
| `ISTAT_API_KEY` | Service key |
| `ISTAT_AUTO_SUBMIT` | `true` to auto-submit after review window (default `true`) |

## Observability

| Variable | Description |
|---|---|
| `SENTRY_DSN` | Error tracking |
| `AXIOM_TOKEN`, `AXIOM_DATASET` | Structured log shipping |
| `SLACK_ALERT_WEBHOOK` | Channel for `CRITICAL` notifications |

## Feature flags

| Variable | Default | Effect |
|---|---|---|
| `FEATURE_AI_CONCIERGE` | `true` | Enable LLM responses |
| `FEATURE_DYNAMIC_PRICING` | `true` | Enable pricing engine in dashboard |
| `FEATURE_DIRECT_BOOKING` | `true` | Enable `/book/[slug]` |
| `FEATURE_SMART_LOCKS` | `true` | Enable lock integrations |

## Verifying configuration

```bash
npm run check:env
```

The check script reports missing required variables and warns on deprecated names. CI runs it on every PR.
