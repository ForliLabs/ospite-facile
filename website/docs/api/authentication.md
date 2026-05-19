---
title: Authentication
sidebar_position: 2
description: Login, sessions, API keys, CSRF and password reset endpoints.
---

# Authentication

## Session-based (dashboard / first-party)

### `POST /api/auth/register`

Create a user and tenant.

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "host@example.com",
    "password": "a-strong-passphrase",
    "name": "Mario Rossi",
    "tenantName": "Casa Rossi"
  }'
```

Sets the `ospite_session` cookie (HttpOnly, SameSite=Lax, Secure in production).

### `POST /api/auth/login`

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{ "email": "host@example.com", "password": "a-strong-passphrase" }'
```

### `POST /api/auth/logout`

Invalidates the session cookie.

### `POST /api/auth/password-reset/request`

```bash
curl -X POST http://localhost:3000/api/auth/password-reset/request \
  -H "Content-Type: application/json" \
  -d '{ "email": "host@example.com" }'
```

Always returns `200`, even for unknown emails, to prevent account enumeration.

### `POST /api/auth/password-reset/confirm`

```bash
curl -X POST http://localhost:3000/api/auth/password-reset/confirm \
  -H "Content-Type: application/json" \
  -d '{ "token": "rst_01HXYZ...", "newPassword": "another-passphrase" }'
```

Tokens are single-use and expire after 60 minutes.

### `GET /api/auth/csrf`

Returns a CSRF token to include in `X-CSRF-Token` on mutating session requests:

```bash
TOKEN=$(curl -s -b cookies.txt http://localhost:3000/api/auth/csrf | jq -r .token)
curl -X POST http://localhost:3000/api/properties \
  -b cookies.txt -H "X-CSRF-Token: $TOKEN" \
  -d '{ ... }'
```

API key requests don't need CSRF tokens.

## API key based (server-to-server)

### `POST /api/v1/keys`

Create a key. Requires an active session.

```bash
curl -X POST http://localhost:3000/api/v1/keys \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{ "name": "CI export", "scopes": ["read:bookings"] }'
```

### `GET /api/v1/keys`

List keys (metadata only — secrets are write-once).

### `DELETE /api/v1/keys/{id}`

Revoke a key. Immediately invalidates all in-flight requests using it.

## Sessions vs keys

| | Sessions | API keys |
|---|---|---|
| Lifetime | 30 days, sliding | Until revoked |
| CSRF required | Yes | No |
| Scopes | Full user permissions | Restricted by `scopes` |
| Audit trail | `User.lastSeenAt` | Per-request log in `ApiAuditLog` |
| Best for | Browsers | Scripts, integrations, mobile apps |
