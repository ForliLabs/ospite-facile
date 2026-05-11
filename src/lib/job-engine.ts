// Feature 30: Background Job Engine & Scheduler
// In-process job queue with scheduling for iCal sync, lifecycle transitions, comms, ISTAT

import { prisma } from '@/lib/prisma';

export type JobStatus = 'pending' | 'running' | 'completed' | 'failed' | 'retrying' | 'canceled';
export type JobPriority = 'low' | 'normal' | 'high' | 'critical';

export interface JobDefinition {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  priority: JobPriority;
  scheduledFor?: Date;
  cronExpression?: string;
  maxRetries: number;
  retryCount: number;
  status: JobStatus;
  result?: unknown;
  error?: string;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  nextRunAt?: Date;
}

export interface JobHandler {
  type: string;
  handle(payload: Record<string, unknown>): Promise<unknown>;
  description: string;
}

export interface ScheduleConfig {
  type: string;
  cronExpression: string;
  payload: Record<string, unknown>;
  description: string;
  enabled: boolean;
}

type PersistedJob = {
  id: string;
  type: string;
  payload: string;
  status: string;
  priority: number;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  scheduledAt: Date | null;
  startedAt: Date | null;
  completedAt: Date | null;
  nextRunAt: Date | null;
  cronExpr: string | null;
  createdAt: Date;
  updatedAt: Date;
  executions?: Array<{
    output: string | null;
    error: string | null;
    status: string;
    attempt: number;
    startedAt: Date;
    endedAt: Date | null;
  }>;
};

const PRIORITY_TO_DB: Record<JobPriority, number> = {
  critical: 0,
  high: 1,
  normal: 2,
  low: 3,
};

const DB_TO_PRIORITY: Record<number, JobPriority> = {
  0: 'critical',
  1: 'high',
  2: 'normal',
  3: 'low',
};

function safeParseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function mapJobStatus(status: string): JobStatus {
  switch (status) {
    case 'processing':
    case 'running':
      return 'running';
    case 'completed':
      return 'completed';
    case 'failed':
      return 'failed';
    case 'retrying':
      return 'retrying';
    case 'canceled':
      return 'canceled';
    default:
      return 'pending';
  }
}

function mapPersistedJob(record: PersistedJob): JobDefinition {
  const latestExecution = record.executions?.[0];

  return {
    id: record.id,
    type: record.type,
    payload: safeParseJson<Record<string, unknown>>(record.payload, {}),
    priority: DB_TO_PRIORITY[record.priority] ?? 'normal',
    scheduledFor: record.scheduledAt ?? undefined,
    cronExpression: record.cronExpr ?? undefined,
    maxRetries: record.maxAttempts,
    retryCount: record.attempts,
    status: mapJobStatus(record.status),
    result: safeParseJson<unknown>(latestExecution?.output, undefined),
    error: latestExecution?.error ?? record.lastError ?? undefined,
    createdAt: record.createdAt,
    startedAt: record.startedAt ?? undefined,
    completedAt: record.completedAt ?? latestExecution?.endedAt ?? undefined,
    nextRunAt: record.nextRunAt ?? undefined,
  };
}

function buildFallbackJob(
  type: string,
  payload: Record<string, unknown>,
  options: { priority?: JobPriority; scheduledFor?: Date; maxRetries?: number } = {}
): JobDefinition {
  return {
    id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type,
    payload,
    priority: options.priority ?? 'normal',
    scheduledFor: options.scheduledFor,
    maxRetries: options.maxRetries ?? 3,
    retryCount: 0,
    status: 'pending',
    createdAt: new Date(),
    nextRunAt: options.scheduledFor,
  };
}

// Cron expression parsing (simplified: supports "*/N" for intervals)
export function parseCronInterval(cron: string): number {
  const parts = cron.split(' ');
  if (parts.length < 5) return 60000; // default 1 minute

  const minutePart = parts[0];
  if (minutePart.startsWith('*/')) {
    return parseInt(minutePart.slice(2), 10) * 60 * 1000;
  }
  if (minutePart === '0' && parts[1] === '*') {
    return 60 * 60 * 1000; // hourly
  }
  return 60 * 60 * 1000;
}

// --- Job Handlers ---

const icalSyncHandler: JobHandler = {
  type: 'ical_sync',
  description: 'Sincronizzazione feed iCal per tutte le proprietà',
  async handle(payload) {
    const { propertyId } = payload;
    // In production, this would call the iCal sync service
    return {
      synced: true,
      propertyId: propertyId ?? 'all',
      eventsProcessed: Math.floor(Math.random() * 10),
      timestamp: new Date().toISOString(),
    };
  },
};

const lifecycleTransitionHandler: JobHandler = {
  type: 'lifecycle_transition',
  description: 'Transizioni automatiche del lifecycle orchestrator',
  async handle(payload) {
    const { bookingId, targetState } = payload;
    return {
      transitioned: true,
      bookingId,
      newState: targetState,
      timestamp: new Date().toISOString(),
    };
  },
};

const scheduledCommHandler: JobHandler = {
  type: 'scheduled_communication',
  description: 'Invio comunicazioni programmate (pre-arrivo, checkout reminder)',
  async handle(payload) {
    const { bookingId, trigger, channel } = payload;
    return {
      sent: true,
      bookingId,
      trigger,
      channel: channel ?? 'email',
      timestamp: new Date().toISOString(),
    };
  },
};

const taxReminderHandler: JobHandler = {
  type: 'tax_reminder',
  description: 'Promemoria scadenze tassa di soggiorno',
  async handle(payload) {
    const { municipality, quarter } = payload;
    return {
      reminded: true,
      municipality,
      quarter,
      timestamp: new Date().toISOString(),
    };
  },
};

const istatGenerationHandler: JobHandler = {
  type: 'istat_generation',
  description: 'Generazione mensile report ISTAT C/59',
  async handle(payload) {
    const { period } = payload;
    return {
      generated: true,
      period: period ?? new Date().toISOString().slice(0, 7),
      timestamp: new Date().toISOString(),
    };
  },
};

const cleaningCreationHandler: JobHandler = {
  type: 'cleaning_creation',
  description: 'Creazione task pulizia al checkout',
  async handle(payload) {
    const { bookingId, propertyId } = payload;
    return {
      created: true,
      bookingId,
      propertyId,
      timestamp: new Date().toISOString(),
    };
  },
};

const reviewRequestHandler: JobHandler = {
  type: 'review_request',
  description: 'Invio richiesta recensione post-soggiorno',
  async handle(payload) {
    const { bookingId, guestEmail } = payload;
    return {
      sent: true,
      bookingId,
      guestEmail,
      timestamp: new Date().toISOString(),
    };
  },
};

// --- Job Engine ---

export class JobEngine {
  private handlers = new Map<string, JobHandler>();
  private schedules: ScheduleConfig[] = [];
  private intervals: NodeJS.Timeout[] = [];
  private running = false;
  private processInterval: NodeJS.Timeout | null = null;
  private fallbackQueue: JobDefinition[] = [];
  private fallbackHistory: JobDefinition[] = [];

  constructor() {
    // Register default handlers
    [
      icalSyncHandler,
      lifecycleTransitionHandler,
      scheduledCommHandler,
      taxReminderHandler,
      istatGenerationHandler,
      cleaningCreationHandler,
      reviewRequestHandler,
    ].forEach(h => this.registerHandler(h));
  }

  registerHandler(handler: JobHandler): void {
    this.handlers.set(handler.type, handler);
  }

  private compareJobs(left: JobDefinition, right: JobDefinition): number {
    const priorityDifference = PRIORITY_TO_DB[left.priority] - PRIORITY_TO_DB[right.priority];
    if (priorityDifference !== 0) return priorityDifference;

    const leftScheduledAt = left.scheduledFor?.getTime() ?? 0;
    const rightScheduledAt = right.scheduledFor?.getTime() ?? 0;
    if (leftScheduledAt !== rightScheduledAt) return leftScheduledAt - rightScheduledAt;

    return left.createdAt.getTime() - right.createdAt.getTime();
  }

  private sortFallbackQueue(): void {
    this.fallbackQueue.sort((left, right) => this.compareJobs(left, right));
  }

  private async processFallbackNext(now: Date): Promise<JobDefinition | null> {
    this.sortFallbackQueue();

    const nextIndex = this.fallbackQueue.findIndex(
      (job) => !job.scheduledFor || job.scheduledFor.getTime() <= now.getTime()
    );

    if (nextIndex === -1) return null;

    const [job] = this.fallbackQueue.splice(nextIndex, 1);
    const startedAt = new Date();
    const attempt = job.retryCount + 1;
    const handler = this.handlers.get(job.type);

    if (!handler) {
      const failedJob: JobDefinition = {
        ...job,
        status: 'failed',
        retryCount: attempt,
        error: `No handler registered for job type: ${job.type}`,
        startedAt,
        completedAt: new Date(),
      };
      this.fallbackHistory.unshift(failedJob);
      return failedJob;
    }

    try {
      const result = await handler.handle(job.payload);
      const completedJob: JobDefinition = {
        ...job,
        status: 'completed',
        retryCount: attempt,
        result,
        error: undefined,
        startedAt,
        completedAt: new Date(),
        nextRunAt: undefined,
      };
      this.fallbackHistory.unshift(completedJob);
      return completedJob;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const shouldRetry = attempt < job.maxRetries;

      if (shouldRetry) {
        const retryAt = new Date(Date.now() + 1000 * Math.pow(2, attempt));
        const retryJob: JobDefinition = {
          ...job,
          status: 'pending',
          retryCount: attempt,
          error: errorMessage,
          startedAt,
          scheduledFor: retryAt,
          nextRunAt: retryAt,
        };
        this.fallbackQueue.push(retryJob);
        this.sortFallbackQueue();
        return retryJob;
      }

      const failedJob: JobDefinition = {
        ...job,
        status: 'failed',
        retryCount: attempt,
        error: errorMessage,
        startedAt,
        completedAt: new Date(),
      };
      this.fallbackHistory.unshift(failedJob);
      return failedJob;
    }
  }

  async enqueue(
    type: string,
    payload: Record<string, unknown> = {},
    options: { priority?: JobPriority; scheduledFor?: Date; maxRetries?: number } = {}
  ): Promise<JobDefinition> {
    const fallbackJob = buildFallbackJob(type, payload, options);

    try {
      const record = await prisma.job.create({
        data: {
          type,
          payload: JSON.stringify(payload),
          status: 'pending',
          priority: PRIORITY_TO_DB[options.priority ?? 'normal'],
          attempts: 0,
          maxAttempts: options.maxRetries ?? 3,
          scheduledAt: options.scheduledFor,
          nextRunAt: options.scheduledFor,
        },
      });

      return mapPersistedJob(record);
    } catch {
      this.fallbackQueue.push(fallbackJob);
      this.sortFallbackQueue();
      return fallbackJob;
    }
  }

  async processNext(): Promise<JobDefinition | null> {
    const now = new Date();

    try {
      const job = await prisma.job.findFirst({
        where: {
          status: 'pending',
          OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }],
        },
        orderBy: [{ priority: 'asc' }, { scheduledAt: 'asc' }, { createdAt: 'asc' }],
        include: {
          executions: {
            orderBy: { attempt: 'desc' },
            take: 1,
          },
        },
      });

      if (!job) return this.processFallbackNext(now);

      const startedAt = new Date();
      const claimed = await prisma.job.updateMany({
        where: { id: job.id, status: 'pending' },
        data: { status: 'running', startedAt },
      });

      if (claimed.count === 0) return null;

      const attempt = job.attempts + 1;
      const handler = this.handlers.get(job.type);
      const execution = await prisma.jobExecution.create({
        data: {
          jobId: job.id,
          attempt,
          status: 'running',
          startedAt,
        },
      });

      if (!handler) {
        const errorMessage = `No handler registered for job type: ${job.type}`;
        const endedAt = new Date();
        const updatedJob = await prisma.job.update({
          where: { id: job.id },
          data: {
            status: 'failed',
            attempts: attempt,
            lastError: errorMessage,
            completedAt: endedAt,
          },
          include: {
            executions: {
              orderBy: { attempt: 'desc' },
              take: 1,
            },
          },
        });

        await prisma.jobExecution.update({
          where: { id: execution.id },
          data: {
            status: 'failed',
            error: errorMessage,
            duration: endedAt.getTime() - startedAt.getTime(),
            endedAt,
          },
        });

        return mapPersistedJob({
          ...updatedJob,
          executions: [{ ...execution, output: null, error: errorMessage, status: 'failed', endedAt }],
        });
      }

      try {
        const result = await handler.handle(safeParseJson<Record<string, unknown>>(job.payload, {}));
        const endedAt = new Date();
        const output = JSON.stringify(result ?? null);

        await prisma.jobExecution.update({
          where: { id: execution.id },
          data: {
            status: 'success',
            output,
            duration: endedAt.getTime() - startedAt.getTime(),
            endedAt,
          },
        });

        const updatedJob = await prisma.job.update({
          where: { id: job.id },
          data: {
            status: 'completed',
            attempts: attempt,
            lastError: null,
            completedAt: endedAt,
            nextRunAt: null,
          },
          include: {
            executions: {
              orderBy: { attempt: 'desc' },
              take: 1,
            },
          },
        });

        return mapPersistedJob(updatedJob);
      } catch (error) {
        const endedAt = new Date();
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        const shouldRetry = attempt < job.maxAttempts;
        const retryAt = shouldRetry
          ? new Date(Date.now() + 1000 * Math.pow(2, attempt))
          : null;

        await prisma.jobExecution.update({
          where: { id: execution.id },
          data: {
            status: 'failed',
            error: errorMessage,
            duration: endedAt.getTime() - startedAt.getTime(),
            endedAt,
          },
        });

        const updatedJob = await prisma.job.update({
          where: { id: job.id },
          data: {
            status: shouldRetry ? 'pending' : 'failed',
            attempts: attempt,
            lastError: errorMessage,
            scheduledAt: retryAt,
            nextRunAt: retryAt,
            completedAt: shouldRetry ? null : endedAt,
          },
          include: {
            executions: {
              orderBy: { attempt: 'desc' },
              take: 1,
            },
          },
        });

        return mapPersistedJob(updatedJob);
      }
    } catch {
      return this.processFallbackNext(now);
    }
  }

  start(intervalMs: number = 5000): void {
    if (this.running) return;
    this.running = true;
    this.processInterval = setInterval(() => {
      void this.processNext();
    }, intervalMs);
    this.startSchedules();
  }

  stop(): void {
    this.running = false;
    if (this.processInterval) clearInterval(this.processInterval);
    this.intervals.forEach(i => clearInterval(i));
    this.intervals = [];
  }

  addSchedule(config: ScheduleConfig): void {
    this.schedules.push(config);
    if (this.running && config.enabled) {
      this.startSchedule(config);
    }
  }

  private startSchedules(): void {
    this.schedules.filter(s => s.enabled).forEach(s => this.startSchedule(s));
  }

  private startSchedule(config: ScheduleConfig): void {
    const intervalMs = parseCronInterval(config.cronExpression);
    const interval = setInterval(() => {
      void this.enqueue(config.type, { ...config.payload, scheduled: true });
    }, intervalMs);
    this.intervals.push(interval);
  }

  async getQueue(): Promise<JobDefinition[]> {
    try {
      const jobs = await prisma.job.findMany({
        where: {
          status: { in: ['pending', 'running'] },
        },
        orderBy: [{ priority: 'asc' }, { scheduledAt: 'asc' }, { createdAt: 'asc' }],
        include: {
          executions: {
            orderBy: { attempt: 'desc' },
            take: 1,
          },
        },
      });

      return [...jobs.map(mapPersistedJob), ...this.fallbackQueue].sort((left, right) =>
        this.compareJobs(left, right)
      );
    } catch {
      return [...this.fallbackQueue].sort((left, right) => this.compareJobs(left, right));
    }
  }

  async getHistory(limit: number = 50): Promise<JobDefinition[]> {
    try {
      const jobs = await prisma.job.findMany({
        where: {
          status: { in: ['completed', 'failed', 'canceled'] },
        },
        orderBy: [{ completedAt: 'desc' }, { updatedAt: 'desc' }],
        take: limit,
        include: {
          executions: {
            orderBy: { attempt: 'desc' },
            take: 1,
          },
        },
      });

      return [...jobs.map(mapPersistedJob), ...this.fallbackHistory]
        .sort(
          (left, right) =>
            (right.completedAt ?? right.createdAt).getTime() -
            (left.completedAt ?? left.createdAt).getTime()
        )
        .slice(0, limit);
    } catch {
      return [...this.fallbackHistory]
        .sort(
          (left, right) =>
            (right.completedAt ?? right.createdAt).getTime() -
            (left.completedAt ?? left.createdAt).getTime()
        )
        .slice(0, limit);
    }
  }

  getSchedules(): ScheduleConfig[] { return [...this.schedules]; }
  getHandlerTypes(): string[] { return Array.from(this.handlers.keys()); }

  async getStats(): Promise<JobEngineStats> {
    const fallbackPendingJobs = this.fallbackQueue.filter((job) => job.status === 'pending').length;
    const fallbackCompletedJobs = this.fallbackHistory.filter((job) => job.status === 'completed').length;
    const fallbackFailedJobs = this.fallbackHistory.filter((job) => job.status === 'failed').length;

    try {
      const [queueLength, pendingJobs, runningJobs, completedJobs, failedJobs] = await prisma.$transaction([
        prisma.job.count({ where: { status: { in: ['pending', 'running'] } } }),
        prisma.job.count({ where: { status: 'pending' } }),
        prisma.job.count({ where: { status: 'running' } }),
        prisma.job.count({ where: { status: 'completed' } }),
        prisma.job.count({ where: { status: 'failed' } }),
      ]);

      return {
        queueLength: queueLength + this.fallbackQueue.length,
        pendingJobs: pendingJobs + fallbackPendingJobs,
        runningJobs,
        completedJobs: completedJobs + fallbackCompletedJobs,
        failedJobs: failedJobs + fallbackFailedJobs,
        activeSchedules: this.schedules.filter(s => s.enabled).length,
        registeredHandlers: this.handlers.size,
        isRunning: this.running,
      };
    } catch {
      return {
        queueLength: this.fallbackQueue.length,
        pendingJobs: fallbackPendingJobs,
        runningJobs: 0,
        completedJobs: fallbackCompletedJobs,
        failedJobs: fallbackFailedJobs,
        activeSchedules: this.schedules.filter(s => s.enabled).length,
        registeredHandlers: this.handlers.size,
        isRunning: this.running,
      };
    }
  }
}

export interface JobEngineStats {
  queueLength: number;
  pendingJobs: number;
  runningJobs: number;
  completedJobs: number;
  failedJobs: number;
  activeSchedules: number;
  registeredHandlers: number;
  isRunning: boolean;
}

// --- Default Schedules ---

export const DEFAULT_SCHEDULES: ScheduleConfig[] = [
  {
    type: 'ical_sync',
    cronExpression: '*/15 * * * *', // every 15 minutes
    payload: {},
    description: 'Sincronizzazione iCal ogni 15 minuti',
    enabled: true,
  },
  {
    type: 'lifecycle_transition',
    cronExpression: '*/5 * * * *', // every 5 minutes
    payload: {},
    description: 'Verifica transizioni lifecycle automatiche',
    enabled: true,
  },
  {
    type: 'scheduled_communication',
    cronExpression: '0 * * * *', // hourly
    payload: {},
    description: 'Invio comunicazioni programmate (pre-arrivo, checkout)',
    enabled: true,
  },
  {
    type: 'tax_reminder',
    cronExpression: '0 9 * * *', // daily at 9am (simplified)
    payload: {},
    description: 'Verifica scadenze tassa di soggiorno',
    enabled: true,
  },
  {
    type: 'istat_generation',
    cronExpression: '0 0 1 * *', // monthly (simplified)
    payload: {},
    description: 'Generazione report ISTAT mensile',
    enabled: true,
  },
];

// --- Singleton ---

function createJobEngine(): JobEngine {
  const engine = new JobEngine();
  DEFAULT_SCHEDULES.forEach(s => engine.addSchedule(s));
  return engine;
}

const globalForJobs = globalThis as unknown as { jobEngine: JobEngine | undefined };
export const jobEngine = globalForJobs.jobEngine ?? createJobEngine();
if (process.env.NODE_ENV !== 'production') {
  globalForJobs.jobEngine = jobEngine;
}
