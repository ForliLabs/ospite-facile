import { prisma } from '@/lib/prisma';

// Feature 29: Production Integration Bus
// Unified adapter layer for all external integrations with retry, health monitoring, and webhook verification

export type IntegrationProvider = 'stripe' | 'resend' | 'twilio' | 'alloggiati' | 'generic_http';
export type IntegrationStatus = 'healthy' | 'degraded' | 'down' | 'unconfigured';
export type WebhookEventType = 'payment.succeeded' | 'payment.failed' | 'subscription.updated' | 'subscription.canceled' | 'invoice.paid' | 'booking.created' | 'booking.updated' | 'guest.checked_in' | 'guest.checked_out';

export interface IntegrationConfig {
  provider: IntegrationProvider;
  apiKey?: string;
  webhookSecret?: string;
  baseUrl?: string;
  testMode: boolean;
  retryPolicy: RetryPolicy;
}

export interface RetryPolicy {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
}

export interface IntegrationHealthStatus {
  provider: IntegrationProvider;
  status: IntegrationStatus;
  lastCheckAt: string;
  latencyMs: number;
  errorRate: number;
  consecutiveFailures: number;
  message?: string;
}

export interface DeadLetterEntry {
  id: string;
  provider: IntegrationProvider;
  operation: string;
  payload: Record<string, unknown>;
  error: string;
  attempts: number;
  firstAttemptAt: string;
  lastAttemptAt: string;
  status: 'pending' | 'retrying' | 'exhausted' | 'resolved';
}

export interface WebhookEvent {
  id: string;
  provider: IntegrationProvider;
  eventType: WebhookEventType;
  payload: Record<string, unknown>;
  signature?: string;
  receivedAt: string;
  processedAt?: string;
  status: 'received' | 'processing' | 'processed' | 'failed';
}

const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxRetries: 3,
  baseDelayMs: 1000,
  maxDelayMs: 30000,
  backoffMultiplier: 2,
};

// --- Adapter Interface ---

export interface IntegrationAdapter<TRequest = unknown, TResponse = unknown> {
  readonly provider: IntegrationProvider;
  execute(request: TRequest): Promise<IntegrationResult<TResponse>>;
  healthCheck(): Promise<IntegrationHealthStatus>;
  getStatus(): IntegrationStatus;
}

export interface IntegrationResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  retryable: boolean;
  latencyMs: number;
}

// --- Stripe Adapter ---

export interface StripeCheckoutRequest {
  customerId?: string;
  priceId: string;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}

export interface StripeCheckoutResponse {
  sessionId: string;
  checkoutUrl: string;
}

export class StripeAdapter implements IntegrationAdapter<StripeCheckoutRequest, StripeCheckoutResponse> {
  readonly provider = 'stripe' as const;
  private status: IntegrationStatus = 'unconfigured';
  private consecutiveFailures = 0;

  constructor(private config: IntegrationConfig) {
    this.status = config.testMode || config.apiKey ? 'healthy' : 'unconfigured';
  }

  async execute(request: StripeCheckoutRequest): Promise<IntegrationResult<StripeCheckoutResponse>> {
    const start = Date.now();
    if (this.config.testMode || !this.config.apiKey) {
      // Test mode: simulate successful checkout
      return {
        success: true,
        data: {
          sessionId: `cs_test_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
          checkoutUrl: `https://checkout.stripe.com/test/${request.priceId}`,
        },
        retryable: false,
        latencyMs: Date.now() - start,
      };
    }

    try {
      // Production: call Stripe API
      const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          'mode': 'subscription',
          'line_items[0][price]': request.priceId,
          'line_items[0][quantity]': '1',
          'success_url': request.successUrl,
          'cancel_url': request.cancelUrl,
          ...(request.customerId ? { 'customer': request.customerId } : {}),
        }),
      });

      const data = await response.json();
      this.consecutiveFailures = 0;
      this.status = 'healthy';

      return {
        success: response.ok,
        data: { sessionId: data.id, checkoutUrl: data.url },
        error: response.ok ? undefined : data.error?.message,
        retryable: response.status >= 500,
        latencyMs: Date.now() - start,
      };
    } catch (error) {
      this.consecutiveFailures++;
      if (this.consecutiveFailures >= 3) this.status = 'down';
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Stripe API error',
        retryable: true,
        latencyMs: Date.now() - start,
      };
    }
  }

  async healthCheck(): Promise<IntegrationHealthStatus> {
    const start = Date.now();
    if (this.config.testMode) {
      return {
        provider: this.provider,
        status: 'healthy',
        lastCheckAt: new Date().toISOString(),
        latencyMs: Date.now() - start,
        errorRate: 0,
        consecutiveFailures: this.consecutiveFailures,
        message: 'Stripe adapter running in test mode',
      };
    }

    if (!this.config.apiKey) {
      return {
        provider: this.provider,
        status: 'unconfigured',
        lastCheckAt: new Date().toISOString(),
        latencyMs: 0,
        errorRate: 0,
        consecutiveFailures: 0,
        message: 'Stripe API key not configured',
      };
    }
    return {
      provider: this.provider,
      status: this.status,
      lastCheckAt: new Date().toISOString(),
      latencyMs: Date.now() - start,
      errorRate: this.consecutiveFailures > 0 ? this.consecutiveFailures / 10 : 0,
      consecutiveFailures: this.consecutiveFailures,
    };
  }

  getStatus(): IntegrationStatus { return this.status; }
}

// --- Email Adapter (Resend) ---

export interface EmailRequest {
  to: string;
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
}

export interface EmailResponse {
  messageId: string;
  status: 'sent' | 'queued';
}

export class EmailAdapter implements IntegrationAdapter<EmailRequest, EmailResponse> {
  readonly provider = 'resend' as const;
  private status: IntegrationStatus = 'unconfigured';
  private consecutiveFailures = 0;

  constructor(private config: IntegrationConfig) {
    this.status = config.testMode || config.apiKey ? 'healthy' : 'unconfigured';
  }

  async execute(request: EmailRequest): Promise<IntegrationResult<EmailResponse>> {
    const start = Date.now();
    if (this.config.testMode || !this.config.apiKey) {
      return {
        success: true,
        data: {
          messageId: `msg_test_${Date.now()}`,
          status: 'sent',
        },
        retryable: false,
        latencyMs: Date.now() - start,
      };
    }

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: request.from ?? 'Ospite Facile <noreply@ospitefacile.it>',
          to: request.to,
          subject: request.subject,
          html: request.html,
          reply_to: request.replyTo,
        }),
      });

      const data = await response.json();
      this.consecutiveFailures = 0;
      this.status = 'healthy';

      return {
        success: response.ok,
        data: { messageId: data.id, status: 'sent' },
        error: response.ok ? undefined : data.message,
        retryable: response.status >= 500,
        latencyMs: Date.now() - start,
      };
    } catch (error) {
      this.consecutiveFailures++;
      if (this.consecutiveFailures >= 3) this.status = 'down';
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Email API error',
        retryable: true,
        latencyMs: Date.now() - start,
      };
    }
  }

  async healthCheck(): Promise<IntegrationHealthStatus> {
    return {
      provider: this.provider,
      status: this.status,
      lastCheckAt: new Date().toISOString(),
      latencyMs: 0,
      errorRate: this.consecutiveFailures > 0 ? this.consecutiveFailures / 10 : 0,
      consecutiveFailures: this.consecutiveFailures,
    };
  }

  getStatus(): IntegrationStatus { return this.status; }
}

// --- WhatsApp Adapter (Twilio) ---

export interface WhatsAppRequest {
  to: string;
  body: string;
  mediaUrl?: string;
}

export interface WhatsAppResponse {
  messageSid: string;
  status: 'queued' | 'sent';
}

export class WhatsAppAdapter implements IntegrationAdapter<WhatsAppRequest, WhatsAppResponse> {
  readonly provider = 'twilio' as const;
  private status: IntegrationStatus = 'unconfigured';
  private consecutiveFailures = 0;

  constructor(private config: IntegrationConfig & { accountSid?: string }) {
    this.status = config.testMode || (config.apiKey && config.accountSid) ? 'healthy' : 'unconfigured';
  }

  async execute(request: WhatsAppRequest): Promise<IntegrationResult<WhatsAppResponse>> {
    const start = Date.now();
    if (this.config.testMode || !this.config.apiKey) {
      return {
        success: true,
        data: {
          messageSid: `SM_test_${Date.now()}`,
          status: 'queued',
        },
        retryable: false,
        latencyMs: Date.now() - start,
      };
    }

    try {
      const accountSid = this.config.accountSid ?? '';
      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${Buffer.from(`${accountSid}:${this.config.apiKey}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            To: `whatsapp:${request.to}`,
            From: 'whatsapp:+14155238886', // Twilio sandbox
            Body: request.body,
            ...(request.mediaUrl ? { MediaUrl: request.mediaUrl } : {}),
          }),
        }
      );

      const data = await response.json();
      this.consecutiveFailures = 0;
      this.status = 'healthy';

      return {
        success: response.ok,
        data: { messageSid: data.sid, status: data.status },
        error: response.ok ? undefined : data.message,
        retryable: response.status >= 500,
        latencyMs: Date.now() - start,
      };
    } catch (error) {
      this.consecutiveFailures++;
      if (this.consecutiveFailures >= 3) this.status = 'down';
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Twilio API error',
        retryable: true,
        latencyMs: Date.now() - start,
      };
    }
  }

  async healthCheck(): Promise<IntegrationHealthStatus> {
    return {
      provider: this.provider,
      status: this.status,
      lastCheckAt: new Date().toISOString(),
      latencyMs: 0,
      errorRate: this.consecutiveFailures > 0 ? this.consecutiveFailures / 10 : 0,
      consecutiveFailures: this.consecutiveFailures,
    };
  }

  getStatus(): IntegrationStatus { return this.status; }
}

// --- Generic HTTP Adapter ---

export interface HttpAdapterRequest {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
  timeoutMs?: number;
}

export class GenericHttpAdapter implements IntegrationAdapter<HttpAdapterRequest, unknown> {
  readonly provider = 'generic_http' as const;
  private status: IntegrationStatus = 'healthy';
  private consecutiveFailures = 0;

  async execute(request: HttpAdapterRequest): Promise<IntegrationResult<unknown>> {
    const start = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), request.timeoutMs ?? 30000);

    try {
      const response = await fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body ? JSON.stringify(request.body) : undefined,
        signal: controller.signal,
      });

      const data = await response.json().catch(() => null);
      this.consecutiveFailures = 0;
      this.status = 'healthy';

      return {
        success: response.ok,
        data,
        error: response.ok ? undefined : `HTTP ${response.status}`,
        retryable: response.status >= 500,
        latencyMs: Date.now() - start,
      };
    } catch (error) {
      this.consecutiveFailures++;
      if (this.consecutiveFailures >= 3) this.status = 'down';
      return {
        success: false,
        error: error instanceof Error ? error.message : 'HTTP request failed',
        retryable: true,
        latencyMs: Date.now() - start,
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  async healthCheck(): Promise<IntegrationHealthStatus> {
    return {
      provider: this.provider,
      status: this.status,
      lastCheckAt: new Date().toISOString(),
      latencyMs: 0,
      errorRate: 0,
      consecutiveFailures: this.consecutiveFailures,
    };
  }

  getStatus(): IntegrationStatus { return this.status; }
}

// --- Retry Engine ---

export async function executeWithRetry<TReq, TRes>(
  adapter: IntegrationAdapter<TReq, TRes>,
  request: TReq,
  policy: RetryPolicy = DEFAULT_RETRY_POLICY
): Promise<IntegrationResult<TRes>> {
  let lastResult: IntegrationResult<TRes> | null = null;

  for (let attempt = 0; attempt <= policy.maxRetries; attempt++) {
    lastResult = await adapter.execute(request);

    if (lastResult.success || !lastResult.retryable) {
      return lastResult;
    }

    if (attempt < policy.maxRetries) {
      const delay = Math.min(
        policy.baseDelayMs * Math.pow(policy.backoffMultiplier, attempt),
        policy.maxDelayMs
      );
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  return lastResult!;
}

// --- Webhook Signature Verification ---

export async function verifyStripeWebhook(
  payload: string,
  signature: string,
  secret: string
): Promise<boolean> {
  if (!secret) return false;
  try {
    const encoder = new TextEncoder();
    const parts = signature.split(',');
    const timestamp = parts.find(p => p.startsWith('t='))?.slice(2);
    const v1Sig = parts.find(p => p.startsWith('v1='))?.slice(3);

    if (!timestamp || !v1Sig) return false;

    const signedPayload = `${timestamp}.${payload}`;
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(signedPayload));
    const expected = Array.from(new Uint8Array(mac))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    return expected === v1Sig;
  } catch {
    return false;
  }
}

// --- Dead Letter Queue persistence ---

const DEAD_LETTER_JOB_TYPE = 'integration_dead_letter';
const inMemoryDeadLetterQueue: DeadLetterEntry[] = [];

type DeadLetterPayload = {
  provider: IntegrationProvider;
  operation: string;
  payload: Record<string, unknown>;
  firstAttemptAt: string;
  lastAttemptAt: string;
  status: DeadLetterEntry['status'];
};

function safeParseDeadLetterPayload(value: string): DeadLetterPayload | null {
  try {
    return JSON.parse(value) as DeadLetterPayload;
  } catch {
    return null;
  }
}

export async function addToDeadLetterQueue(
  entry: Omit<DeadLetterEntry, 'id' | 'firstAttemptAt' | 'lastAttemptAt' | 'status'>
): Promise<void> {
  const timestamp = new Date().toISOString();

  try {
    await prisma.job.create({
      data: {
        type: DEAD_LETTER_JOB_TYPE,
        payload: JSON.stringify({
          provider: entry.provider,
          operation: entry.operation,
          payload: entry.payload,
          firstAttemptAt: timestamp,
          lastAttemptAt: timestamp,
          status: 'pending',
        }),
        status: 'dead_letter',
        attempts: entry.attempts,
        maxAttempts: entry.attempts,
        lastError: entry.error,
      },
    });
  } catch {
    inMemoryDeadLetterQueue.push({
      id: `dlq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      provider: entry.provider,
      operation: entry.operation,
      payload: entry.payload,
      error: entry.error,
      attempts: entry.attempts,
      firstAttemptAt: timestamp,
      lastAttemptAt: timestamp,
      status: 'pending',
    });
  }
}

export async function getDeadLetterQueue(): Promise<DeadLetterEntry[]> {
  try {
    const records = await prisma.job.findMany({
      where: { type: DEAD_LETTER_JOB_TYPE },
      orderBy: { createdAt: 'desc' },
    });

    return records.map(record => {
      const payload = safeParseDeadLetterPayload(record.payload);

      return {
        id: record.id,
        provider: payload?.provider ?? 'generic_http',
        operation: payload?.operation ?? 'unknown',
        payload: payload?.payload ?? {},
        error: record.lastError ?? 'Unknown error',
        attempts: record.attempts,
        firstAttemptAt: payload?.firstAttemptAt ?? record.createdAt.toISOString(),
        lastAttemptAt: payload?.lastAttemptAt ?? record.updatedAt.toISOString(),
        status: payload?.status ?? 'pending',
      };
    });
  } catch {
    return [...inMemoryDeadLetterQueue].reverse();
  }
}

export async function resolveDeadLetterEntry(id: string): Promise<boolean> {
  try {
    const record = await prisma.job.findFirst({
      where: {
        id,
        type: DEAD_LETTER_JOB_TYPE,
      },
    });

    if (!record) {
      const inMemoryEntry = inMemoryDeadLetterQueue.find((entry) => entry.id === id);
      if (!inMemoryEntry) return false;
      inMemoryEntry.status = 'resolved';
      inMemoryEntry.lastAttemptAt = new Date().toISOString();
      return true;
    }

    const existingPayload = safeParseDeadLetterPayload(record.payload);
    const now = new Date().toISOString();

    await prisma.job.update({
      where: { id },
      data: {
        payload: JSON.stringify({
          provider: existingPayload?.provider ?? 'generic_http',
          operation: existingPayload?.operation ?? 'unknown',
          payload: existingPayload?.payload ?? {},
          firstAttemptAt: existingPayload?.firstAttemptAt ?? record.createdAt.toISOString(),
          lastAttemptAt: now,
          status: 'resolved',
        }),
        completedAt: new Date(now),
      },
    });

    return true;
  } catch {
    const inMemoryEntry = inMemoryDeadLetterQueue.find((entry) => entry.id === id);
    if (!inMemoryEntry) return false;
    inMemoryEntry.status = 'resolved';
    inMemoryEntry.lastAttemptAt = new Date().toISOString();
    return true;
  }
}

// --- Integration Bus Registry ---

export class IntegrationBus {
  private adapters = new Map<IntegrationProvider, IntegrationAdapter>();
  private webhookHandlers = new Map<WebhookEventType, Array<(event: WebhookEvent) => Promise<void>>>();

  register(adapter: IntegrationAdapter): void {
    this.adapters.set(adapter.provider, adapter);
  }

  getAdapter<T extends IntegrationAdapter>(provider: IntegrationProvider): T | undefined {
    return this.adapters.get(provider) as T | undefined;
  }

  async healthCheckAll(): Promise<IntegrationHealthStatus[]> {
    const results: IntegrationHealthStatus[] = [];
    for (const adapter of this.adapters.values()) {
      results.push(await adapter.healthCheck());
    }
    return results;
  }

  onWebhook(eventType: WebhookEventType, handler: (event: WebhookEvent) => Promise<void>): void {
    const handlers = this.webhookHandlers.get(eventType) ?? [];
    handlers.push(handler);
    this.webhookHandlers.set(eventType, handlers);
  }

  async processWebhook(event: WebhookEvent): Promise<void> {
    const handlers = this.webhookHandlers.get(event.eventType) ?? [];
    for (const handler of handlers) {
      try {
        await handler(event);
      } catch (error) {
        await addToDeadLetterQueue({
          provider: event.provider,
          operation: `webhook:${event.eventType}`,
          payload: event.payload,
          error: error instanceof Error ? error.message : 'Webhook handler failed',
          attempts: 1,
        });
      }
    }
  }
}

// --- Singleton Bus Instance ---

function createIntegrationBus(): IntegrationBus {
  const bus = new IntegrationBus();
  const testMode = !process.env.STRIPE_SECRET_KEY;

  bus.register(new StripeAdapter({
    provider: 'stripe',
    apiKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    testMode,
    retryPolicy: DEFAULT_RETRY_POLICY,
  }));

  bus.register(new EmailAdapter({
    provider: 'resend',
    apiKey: process.env.RESEND_API_KEY,
    testMode: !process.env.RESEND_API_KEY,
    retryPolicy: DEFAULT_RETRY_POLICY,
  }));

  bus.register(new WhatsAppAdapter({
    provider: 'twilio',
    apiKey: process.env.TWILIO_AUTH_TOKEN,
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    testMode: !process.env.TWILIO_AUTH_TOKEN,
    retryPolicy: DEFAULT_RETRY_POLICY,
  }));

  bus.register(new GenericHttpAdapter());

  return bus;
}

const globalForBus = globalThis as unknown as { integrationBus: IntegrationBus | undefined };
export const integrationBus = globalForBus.integrationBus ?? createIntegrationBus();
if (process.env.NODE_ENV !== 'production') {
  globalForBus.integrationBus = integrationBus;
}
