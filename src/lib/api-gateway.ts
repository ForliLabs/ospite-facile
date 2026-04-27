// Feature 37: API Gateway & Webhook System
// Public REST API with key auth, rate limiting, OpenAPI docs, and outgoing webhooks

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

// --- API Key Management ---

const apiKeys: ApiKey[] = [];
const rateLimitTracker = new Map<string, { count: number; resetAt: number }>();

export function generateApiKey(userId: string, name: string, permissions: ApiPermission[]): ApiKey {
  const key = `of_live_${generateRandomString(32)}`;
  const apiKey: ApiKey = {
    id: `ak_${Date.now()}_${generateRandomString(6)}`,
    userId,
    name,
    key,
    prefix: key.slice(0, 12),
    permissions,
    rateLimit: 60,
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  apiKeys.push(apiKey);
  return apiKey;
}

export function validateApiKey(key: string): ApiKey | null {
  const found = apiKeys.find(k => k.key === key && k.isActive);
  if (!found) return null;
  if (found.expiresAt && new Date(found.expiresAt) < new Date()) return null;
  found.lastUsedAt = new Date().toISOString();
  return found;
}

export function revokeApiKey(keyId: string, userId: string): boolean {
  const key = apiKeys.find(k => k.id === keyId && k.userId === userId);
  if (!key) return false;
  key.isActive = false;
  return true;
}

export function getUserApiKeys(userId: string): Omit<ApiKey, 'key'>[] {
  return apiKeys
    .filter(k => k.userId === userId)
    .map(({ key: _key, ...rest }) => rest);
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

const webhookSubscriptions: WebhookSubscription[] = [];
const webhookDeliveries: WebhookDelivery[] = [];

export function createWebhookSubscription(
  userId: string,
  url: string,
  events: WebhookEventType[]
): WebhookSubscription {
  const sub: WebhookSubscription = {
    id: `wh_${Date.now()}_${generateRandomString(6)}`,
    userId,
    url,
    events,
    secret: `whsec_${generateRandomString(24)}`,
    isActive: true,
    failureCount: 0,
    createdAt: new Date().toISOString(),
  };
  webhookSubscriptions.push(sub);
  return sub;
}

export function getUserWebhooks(userId: string): WebhookSubscription[] {
  return webhookSubscriptions.filter(s => s.userId === userId);
}

export function deleteWebhook(webhookId: string, userId: string): boolean {
  const idx = webhookSubscriptions.findIndex(s => s.id === webhookId && s.userId === userId);
  if (idx === -1) return false;
  webhookSubscriptions.splice(idx, 1);
  return true;
}

export async function deliverWebhook(
  event: WebhookEventType,
  payload: Record<string, unknown>,
  userId?: string
): Promise<WebhookDelivery[]> {
  const subs = webhookSubscriptions.filter(
    s => s.isActive && s.events.includes(event) && (!userId || s.userId === userId)
  );

  const deliveries: WebhookDelivery[] = [];

  for (const sub of subs) {
    const delivery: WebhookDelivery = {
      id: `wd_${Date.now()}_${generateRandomString(6)}`,
      subscriptionId: sub.id,
      event,
      payload,
      deliveredAt: new Date().toISOString(),
      success: false,
    };

    try {
      // Sign the payload
      const signature = await signWebhookPayload(JSON.stringify(payload), sub.secret);

      const response = await fetch(sub.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': event,
          'X-Webhook-ID': delivery.id,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      });

      delivery.statusCode = response.status;
      delivery.success = response.ok;
      delivery.responseBody = await response.text().catch(() => '');

      if (!response.ok) {
        sub.failureCount++;
        if (sub.failureCount >= 10) sub.isActive = false; // Auto-disable after 10 failures
      } else {
        sub.failureCount = 0;
        sub.lastDeliveredAt = new Date().toISOString();
      }
    } catch (error) {
      delivery.success = false;
      delivery.responseBody = error instanceof Error ? error.message : 'Delivery failed';
      sub.failureCount++;
    }

    webhookDeliveries.push(delivery);
    deliveries.push(delivery);
  }

  return deliveries;
}

export function getWebhookDeliveries(subscriptionId: string, limit: number = 20): WebhookDelivery[] {
  return webhookDeliveries
    .filter(d => d.subscriptionId === subscriptionId)
    .sort((a, b) => new Date(b.deliveredAt).getTime() - new Date(a.deliveredAt).getTime())
    .slice(0, limit);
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
