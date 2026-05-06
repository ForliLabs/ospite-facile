// Feature 37: API Gateway & Webhook System
// Public REST API with key auth, rate limiting, OpenAPI docs, and outgoing webhooks

import { createHash } from 'node:crypto';

import { prisma } from '@/lib/prisma';

export interface ApiKey {
  id: string;
  userId: string;
  name: string;
  key: string;
  prefix: string; // first 8 chars for display
  permissions: ApiPermission[];
  rateLimit: number; // requests per minute
  isActive: boolean;
  lastUsedAt?: string;
  createdAt: string;
  expiresAt?: string;
}

export type ApiPermission =
  | 'properties:read'
  | 'properties:write'
  | 'bookings:read'
  | 'bookings:write'
  | 'availability:read'
  | 'pricing:read'
  | 'pricing:write'
  | 'compliance:read'
  | 'guests:read'
  | 'webhooks:manage';

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetAt: string;
}

export interface WebhookSubscription {
  id: string;
  userId: string;
  url: string;
  events: WebhookEventType[];
  secret: string;
  isActive: boolean;
  failureCount: number;
  lastDeliveredAt?: string;
  createdAt: string;
}

export type WebhookEventType =
  | 'booking.created'
  | 'booking.updated'
  | 'booking.canceled'
  | 'guest.checked_in'
  | 'guest.checked_out'
  | 'property.updated'
  | 'cleaning.completed'
  | 'review.received'
  | 'compliance.deadline';

export interface WebhookDelivery {
  id: string;
  subscriptionId: string;
  event: WebhookEventType;
  payload: Record<string, unknown>;
  statusCode?: number;
  responseBody?: string;
  deliveredAt: string;
  success: boolean;
}

// OpenAPI specification structure
export interface OpenApiSpec {
  openapi: string;
  info: { title: string; version: string; description: string };
  paths: Record<string, unknown>;
  components: Record<string, unknown>;
}

type PersistedApiKeyRecord = {
  id: string;
  userId: string;
  name: string;
  keyHash: string;
  keyPrefix: string;
  permissions: string;
  lastUsedAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type PersistedWebhookSubscription = {
  id: string;
  userId: string;
  url: string;
  events: string;
  secret: string;
  isActive: boolean;
  failCount: number;
  createdAt: Date;
  updatedAt: Date;
  deliveries?: Array<{ deliveredAt: Date | null }>;
};

type PersistedWebhookDelivery = {
  id: string;
  subscriptionId: string;
  event: string;
  payload: string;
  statusCode: number | null;
  responseBody: string | null;
  attempts: number;
  deliveredAt: Date | null;
  createdAt: Date;
};

const DEFAULT_RATE_LIMIT = 60;

function safeParseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function hashApiKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}

function mapApiKeyRecord(record: PersistedApiKeyRecord, plainTextKey: string = ''): ApiKey {
  return {
    id: record.id,
    userId: record.userId,
    name: record.name,
    key: plainTextKey,
    prefix: record.keyPrefix,
    permissions: safeParseJson<ApiPermission[]>(record.permissions, []),
    rateLimit: DEFAULT_RATE_LIMIT,
    isActive: record.isActive,
    lastUsedAt: record.lastUsedAt?.toISOString(),
    createdAt: record.createdAt.toISOString(),
    expiresAt: record.expiresAt?.toISOString(),
  };
}

function mapWebhookSubscriptionRecord(record: PersistedWebhookSubscription): WebhookSubscription {
  return {
    id: record.id,
    userId: record.userId,
    url: record.url,
    events: safeParseJson<WebhookEventType[]>(record.events, []),
    secret: record.secret,
    isActive: record.isActive,
    failureCount: record.failCount,
    lastDeliveredAt: record.deliveries?.[0]?.deliveredAt?.toISOString(),
    createdAt: record.createdAt.toISOString(),
  };
}

function mapWebhookDeliveryRecord(record: PersistedWebhookDelivery): WebhookDelivery {
  const deliveredAt = record.deliveredAt ?? record.createdAt;
  const statusCode = record.statusCode ?? undefined;

  return {
    id: record.id,
    subscriptionId: record.subscriptionId,
    event: record.event as WebhookEventType,
    payload: safeParseJson<Record<string, unknown>>(record.payload, {}),
    statusCode,
    responseBody: record.responseBody ?? undefined,
    deliveredAt: deliveredAt.toISOString(),
    success: typeof statusCode === 'number' ? statusCode >= 200 && statusCode < 300 : false,
  };
}

// --- API Key Management ---

const rateLimitTracker = new Map<string, { count: number; resetAt: number }>();

export async function generateApiKey(userId: string, name: string, permissions: ApiPermission[]): Promise<ApiKey> {
  const key = `of_live_${generateRandomString(32)}`;
  const fallbackApiKey: ApiKey = {
    id: `ak_${Date.now()}_${generateRandomString(6)}`,
    userId,
    name,
    key,
    prefix: key.slice(0, 8),
    permissions,
    rateLimit: DEFAULT_RATE_LIMIT,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  try {
    const record = await prisma.apiKeyRecord.create({
      data: {
        userId,
        name,
        keyHash: hashApiKey(key),
        keyPrefix: key.slice(0, 8),
        permissions: JSON.stringify(permissions),
        isActive: true,
      },
    });

    return mapApiKeyRecord(record, key);
  } catch {
    return fallbackApiKey;
  }
}

export async function validateApiKey(key: string): Promise<ApiKey | null> {
  try {
    const record = await prisma.apiKeyRecord.findUnique({
      where: { keyHash: hashApiKey(key) },
    });

    if (!record || !record.isActive) return null;
    if (record.expiresAt && new Date(record.expiresAt) < new Date()) return null;

    await prisma.apiKeyRecord.update({
      where: { id: record.id },
      data: { lastUsedAt: new Date() },
    });

    return mapApiKeyRecord({ ...record, lastUsedAt: new Date() }, key);
  } catch {
    return null;
  }
}

export async function revokeApiKey(keyId: string, userId: string): Promise<boolean> {
  try {
    const result = await prisma.apiKeyRecord.updateMany({
      where: {
        id: keyId,
        userId,
      },
      data: {
        isActive: false,
      },
    });

    return result.count > 0;
  } catch {
    return false;
  }
}

export async function getUserApiKeys(userId: string): Promise<Omit<ApiKey, 'key'>[]> {
  try {
    const records = await prisma.apiKeyRecord.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return records.map(record => {
      const mapped = mapApiKeyRecord(record);
      return {
        id: mapped.id,
        userId: mapped.userId,
        name: mapped.name,
        prefix: mapped.prefix,
        permissions: mapped.permissions,
        rateLimit: mapped.rateLimit,
        isActive: mapped.isActive,
        lastUsedAt: mapped.lastUsedAt,
        createdAt: mapped.createdAt,
        expiresAt: mapped.expiresAt,
      };
    });
  } catch {
    return [];
  }
}

// --- Rate Limiting ---

export function checkRateLimit(apiKeyId: string, limit: number): RateLimitInfo {
  const now = Date.now();
  const windowMs = 60 * 1000;
  let tracker = rateLimitTracker.get(apiKeyId);

  if (!tracker || tracker.resetAt <= now) {
    tracker = { count: 0, resetAt: now + windowMs };
    rateLimitTracker.set(apiKeyId, tracker);
  }

  tracker.count++;
  const remaining = Math.max(0, limit - tracker.count);

  return {
    limit,
    remaining,
    resetAt: new Date(tracker.resetAt).toISOString(),
  };
}

export function isRateLimited(info: RateLimitInfo): boolean {
  return info.remaining <= 0;
}

// --- Webhook Management ---

export async function createWebhookSubscription(
  userId: string,
  url: string,
  events: WebhookEventType[]
): Promise<WebhookSubscription> {
  const fallbackSubscription: WebhookSubscription = {
    id: `wh_${Date.now()}_${generateRandomString(6)}`,
    userId,
    url,
    events,
    secret: `whsec_${generateRandomString(24)}`,
    isActive: true,
    failureCount: 0,
    createdAt: new Date().toISOString(),
  };

  try {
    const record = await prisma.webhookSubscription.create({
      data: {
        userId,
        url,
        events: JSON.stringify(events),
        secret: fallbackSubscription.secret,
        isActive: true,
        failCount: 0,
      },
      include: {
        deliveries: {
          orderBy: { deliveredAt: 'desc' },
          take: 1,
          select: { deliveredAt: true },
        },
      },
    });

    return mapWebhookSubscriptionRecord(record);
  } catch {
    return fallbackSubscription;
  }
}

export async function getUserWebhooks(userId: string): Promise<WebhookSubscription[]> {
  try {
    const records = await prisma.webhookSubscription.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        deliveries: {
          orderBy: { deliveredAt: 'desc' },
          take: 1,
          select: { deliveredAt: true },
        },
      },
    });

    return records.map(mapWebhookSubscriptionRecord);
  } catch {
    return [];
  }
}

export async function deleteWebhook(webhookId: string, userId: string): Promise<boolean> {
  try {
    const result = await prisma.webhookSubscription.deleteMany({
      where: {
        id: webhookId,
        userId,
      },
    });

    return result.count > 0;
  } catch {
    return false;
  }
}

export async function deliverWebhook(
  event: WebhookEventType,
  payload: Record<string, unknown>,
  userId?: string
): Promise<WebhookDelivery[]> {
  try {
    const subscriptions = await prisma.webhookSubscription.findMany({
      where: {
        isActive: true,
        ...(userId ? { userId } : {}),
      },
    });

    const matchingSubscriptions = subscriptions.filter(subscription =>
      safeParseJson<WebhookEventType[]>(subscription.events, []).includes(event)
    );

    const deliveries: WebhookDelivery[] = [];

    for (const subscription of matchingSubscriptions) {
      const deliveryRecord = await prisma.webhookDelivery.create({
        data: {
          subscriptionId: subscription.id,
          event,
          payload: JSON.stringify(payload),
          attempts: 1,
        },
      });

      let statusCode: number | undefined;
      let responseBody = '';
      let deliveredAt = new Date();
      let success = false;
      let nextFailureCount = subscription.failCount;
      let shouldRemainActive = subscription.isActive;

      try {
        // Sign the payload
        const signature = await signWebhookPayload(JSON.stringify(payload), subscription.secret);

        const response = await fetch(subscription.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Webhook-Signature': signature,
            'X-Webhook-Event': event,
            'X-Webhook-ID': deliveryRecord.id,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(10000),
        });

        statusCode = response.status;
        success = response.ok;
        responseBody = await response.text().catch(() => '');
        deliveredAt = new Date();

        if (!response.ok) {
          nextFailureCount += 1;
          shouldRemainActive = nextFailureCount < 10;
        } else {
          nextFailureCount = 0;
        }
      } catch (error) {
        success = false;
        responseBody = error instanceof Error ? error.message : 'Delivery failed';
        deliveredAt = new Date();
        nextFailureCount += 1;
        shouldRemainActive = nextFailureCount < 10;
      }

      await prisma.webhookDelivery.update({
        where: { id: deliveryRecord.id },
        data: {
          statusCode,
          responseBody,
          deliveredAt,
        },
      });

      await prisma.webhookSubscription.update({
        where: { id: subscription.id },
        data: {
          failCount: nextFailureCount,
          isActive: shouldRemainActive,
        },
      });

      deliveries.push({
        id: deliveryRecord.id,
        subscriptionId: subscription.id,
        event,
        payload,
        statusCode,
        responseBody,
        deliveredAt: deliveredAt.toISOString(),
        success,
      });
    }

    return deliveries;
  } catch {
    return [];
  }
}

export async function getWebhookDeliveries(subscriptionId: string, limit: number = 20): Promise<WebhookDelivery[]> {
  try {
    const records = await prisma.webhookDelivery.findMany({
      where: { subscriptionId },
      orderBy: [{ deliveredAt: 'desc' }, { createdAt: 'desc' }],
      take: limit,
    });

    return records.map(mapWebhookDeliveryRecord);
  } catch {
    return [];
  }
}

async function signWebhookPayload(payload: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  return Array.from(new Uint8Array(mac))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateRandomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

// --- OpenAPI Specification ---

export function getOpenApiSpec(): OpenApiSpec {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Ospite Facile API',
      version: '1.0.0',
      description: 'API pubblica per la gestione di affitti brevi in Italia. Autenticazione tramite API key.',
    },
    paths: {
      '/api/v1/properties': {
        get: {
          summary: 'Lista proprietà',
          tags: ['Properties'],
          security: [{ apiKey: [] }],
          responses: { 200: { description: 'Lista delle proprietà' } },
        },
        post: {
          summary: 'Crea proprietà',
          tags: ['Properties'],
          security: [{ apiKey: [] }],
          responses: { 201: { description: 'Proprietà creata' } },
        },
      },
      '/api/v1/bookings': {
        get: {
          summary: 'Lista prenotazioni',
          tags: ['Bookings'],
          security: [{ apiKey: [] }],
          parameters: [
            { name: 'propertyId', in: 'query', schema: { type: 'string' } },
            { name: 'status', in: 'query', schema: { type: 'string' } },
          ],
          responses: { 200: { description: 'Lista delle prenotazioni' } },
        },
      },
      '/api/v1/availability': {
        get: {
          summary: 'Verifica disponibilità',
          tags: ['Availability'],
          security: [{ apiKey: [] }],
          parameters: [
            { name: 'propertyId', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'startDate', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
            { name: 'endDate', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
          ],
          responses: { 200: { description: 'Stato disponibilità' } },
        },
      },
      '/api/v1/pricing': {
        get: {
          summary: 'Ottieni tariffe per date',
          tags: ['Pricing'],
          security: [{ apiKey: [] }],
          responses: { 200: { description: 'Tariffe calcolate' } },
        },
      },
      '/api/v1/webhooks': {
        get: {
          summary: 'Lista webhook sottoscritti',
          tags: ['Webhooks'],
          security: [{ apiKey: [] }],
          responses: { 200: { description: 'Lista webhook' } },
        },
        post: {
          summary: 'Crea webhook subscription',
          tags: ['Webhooks'],
          security: [{ apiKey: [] }],
          responses: { 201: { description: 'Webhook creato' } },
        },
      },
      '/api/moonshots': {
        get: {
          summary: 'Restituisce il portfolio moonshot e i prototipi strategici',
          tags: ['Moonshots'],
          parameters: [
            { name: 'feature', in: 'query', schema: { type: 'string' } },
          ],
          responses: { 200: { description: 'Analisi moonshot e/o singolo prototipo' } },
        },
      },
    },
    components: {
      securitySchemes: {
        apiKey: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
          description: 'API key generata dal dashboard Ospite Facile',
        },
      },
    },
  };
}

// --- Available Event Types ---

export const WEBHOOK_EVENT_DESCRIPTIONS: Record<WebhookEventType, string> = {
  'booking.created': 'Nuova prenotazione creata',
  'booking.updated': 'Prenotazione aggiornata',
  'booking.canceled': 'Prenotazione cancellata',
  'guest.checked_in': 'Ospite ha fatto check-in',
  'guest.checked_out': 'Ospite ha fatto check-out',
  'property.updated': 'Proprietà aggiornata',
  'cleaning.completed': 'Pulizia completata',
  'review.received': 'Nuova recensione ricevuta',
  'compliance.deadline': 'Scadenza compliance in avvicinamento',
};

export const ALL_PERMISSIONS: { value: ApiPermission; label: string }[] = [
  { value: 'properties:read', label: 'Proprietà (lettura)' },
  { value: 'properties:write', label: 'Proprietà (scrittura)' },
  { value: 'bookings:read', label: 'Prenotazioni (lettura)' },
  { value: 'bookings:write', label: 'Prenotazioni (scrittura)' },
  { value: 'availability:read', label: 'Disponibilità (lettura)' },
  { value: 'pricing:read', label: 'Prezzi (lettura)' },
  { value: 'pricing:write', label: 'Prezzi (scrittura)' },
  { value: 'compliance:read', label: 'Compliance (lettura)' },
  { value: 'guests:read', label: 'Ospiti (lettura)' },
  { value: 'webhooks:manage', label: 'Webhook (gestione)' },
];
