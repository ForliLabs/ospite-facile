// Feature 38: Smart Lock & IoT Access Management
// Integration with smart lock providers (Nuki, Yale, TTLock) for automated guest access

import { prisma } from '@/lib/prisma';

export type LockProvider = 'nuki' | 'yale' | 'august' | 'ttlock' | 'generic';
export type LockStatus = 'locked' | 'unlocked' | 'jammed' | 'offline' | 'unknown';
export type AccessCodeStatus = 'active' | 'pending' | 'expired' | 'revoked';

export interface SmartLock {
  id: string;
  propertyId: string;
  provider: LockProvider;
  externalId: string; // Provider's lock ID
  name: string; // e.g., "Porta principale", "Ingresso palazzo"
  location: string; // main_door | apartment | garage | building_entrance
  status: LockStatus;
  batteryLevel: number; // 0-100
  lastActivityAt?: string;
  firmwareVersion?: string;
  isOnline: boolean;
}

export interface AccessCode {
  id: string;
  lockId: string;
  bookingId: string;
  code: string;
  guestName: string;
  status: AccessCodeStatus;
  validFrom: string; // ISO datetime
  validUntil: string; // ISO datetime
  createdAt: string;
  activatedAt?: string;
  deactivatedAt?: string;
  usageCount: number;
}

export interface AccessEvent {
  id: string;
  lockId: string;
  eventType: 'lock' | 'unlock' | 'code_used' | 'code_failed' | 'manual_override' | 'battery_low' | 'tamper';
  accessCodeId?: string;
  guestName?: string;
  timestamp: string;
  details?: string;
}

export interface LockAlert {
  id: string;
  lockId: string;
  propertyId: string;
  type: 'battery_low' | 'offline' | 'failed_access' | 'unexpected_access' | 'tamper' | 'jammed';
  severity: 'info' | 'warning' | 'critical';
  message: string;
  acknowledged: boolean;
  createdAt: string;
}

type PersistedAccessCode = {
  id: string;
  propertyId: string;
  bookingId: string | null;
  code: string;
  codeType: string;
  lockProvider: string;
  status: string;
  startAt: Date;
  endAt: Date;
  usedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  events?: PersistedLockEvent[];
};

type PersistedLockEvent = {
  id: string;
  accessCodeId: string;
  eventType: string;
  details: string;
  timestamp: Date;
  accessCode?: PersistedAccessCode;
};

const SYSTEM_CODE_TYPE = 'system';
const PUBLIC_ACCESS_EVENT_TYPES = new Set<AccessEvent['eventType']>([
  'lock',
  'unlock',
  'code_used',
  'code_failed',
  'manual_override',
  'battery_low',
  'tamper',
]);

function safeParseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function normalizeAccessCodeStatus(value: string): AccessCodeStatus {
  return (['active', 'pending', 'expired', 'revoked'] as AccessCodeStatus[]).includes(value as AccessCodeStatus)
    ? (value as AccessCodeStatus)
    : 'pending';
}

// --- Lock Provider Adapter Interface ---

export interface LockProviderAdapter {
  provider: LockProvider;
  listLocks(): Promise<SmartLock[]>;
  getLockStatus(externalId: string): Promise<LockStatus>;
  lock(externalId: string): Promise<boolean>;
  unlock(externalId: string): Promise<boolean>;
  createAccessCode(externalId: string, code: string, validFrom: string, validUntil: string): Promise<boolean>;
  revokeAccessCode(externalId: string, code: string): Promise<boolean>;
  getAccessLog(externalId: string, limit?: number): Promise<AccessEvent[]>;
  getBatteryLevel(externalId: string): Promise<number>;
}

// --- Nuki Adapter (simulated) ---

export class NukiAdapter implements LockProviderAdapter {
  provider: LockProvider = 'nuki';

  async listLocks(): Promise<SmartLock[]> {
    // In production: call Nuki Web API
    return [];
  }

  async getLockStatus(_externalId: string): Promise<LockStatus> {
    return 'locked';
  }

  async lock(_externalId: string): Promise<boolean> {
    return true;
  }

  async unlock(_externalId: string): Promise<boolean> {
    return true;
  }

  async createAccessCode(_externalId: string, _code: string, _validFrom: string, _validUntil: string): Promise<boolean> {
    return true;
  }

  async revokeAccessCode(_externalId: string, _code: string): Promise<boolean> {
    return true;
  }

  async getAccessLog(_externalId: string, _limit?: number): Promise<AccessEvent[]> {
    return [];
  }

  async getBatteryLevel(_externalId: string): Promise<number> {
    return 85;
  }
}

// --- TTLock Adapter (simulated) ---

export class TTLockAdapter implements LockProviderAdapter {
  provider: LockProvider = 'ttlock';

  async listLocks(): Promise<SmartLock[]> { return []; }
  async getLockStatus(_externalId: string): Promise<LockStatus> { return 'locked'; }
  async lock(_externalId: string): Promise<boolean> { return true; }
  async unlock(_externalId: string): Promise<boolean> { return true; }
  async createAccessCode(_externalId: string, _code: string, _validFrom: string, _validUntil: string): Promise<boolean> { return true; }
  async revokeAccessCode(_externalId: string, _code: string): Promise<boolean> { return true; }
  async getAccessLog(_externalId: string, _limit?: number): Promise<AccessEvent[]> { return []; }
  async getBatteryLevel(_externalId: string): Promise<number> { return 90; }
}

// --- Smart Lock Manager ---

export class SmartLockManager {
  private adapters = new Map<LockProvider, LockProviderAdapter>();
  private locks: SmartLock[] = [];
  private alerts: LockAlert[] = [];

  constructor() {
    this.adapters.set('nuki', new NukiAdapter());
    this.adapters.set('ttlock', new TTLockAdapter());
  }

  registerAdapter(adapter: LockProviderAdapter): void {
    this.adapters.set(adapter.provider, adapter);
  }

  private getLock(lockId: string): SmartLock | undefined {
    return this.locks.find(lock => lock.id === lockId);
  }

  private findLockId(propertyId: string, provider: string, details: Record<string, unknown>): string {
    if (typeof details.lockId === 'string') return details.lockId;
    const lock = this.locks.find(candidate => candidate.propertyId === propertyId && candidate.provider === provider);
    return lock?.id ?? propertyId;
  }

  private mapAccessCodeRecord(record: PersistedAccessCode): AccessCode {
    const events = record.events ?? [];
    const createdEvent = events.find(event => event.eventType === 'code_created');
    const activatedEvent = events.find(event => event.eventType === 'code_activated');
    const revokedEvent = events.find(event => event.eventType === 'code_revoked');
    const createdDetails = safeParseJson<Record<string, unknown>>(createdEvent?.details, {});

    return {
      id: record.id,
      lockId: this.findLockId(record.propertyId, record.lockProvider, createdDetails),
      bookingId: record.bookingId ?? '',
      code: record.code,
      guestName: typeof createdDetails.guestName === 'string' ? createdDetails.guestName : '',
      status: normalizeAccessCodeStatus(record.status),
      validFrom: record.startAt.toISOString(),
      validUntil: record.endAt.toISOString(),
      createdAt: record.createdAt.toISOString(),
      activatedAt: activatedEvent?.timestamp.toISOString(),
      deactivatedAt: revokedEvent?.timestamp.toISOString(),
      usageCount: events.filter(event => event.eventType === 'code_used').length,
    };
  }

  private mapAccessEventRecord(record: PersistedLockEvent): AccessEvent | null {
    if (!record.accessCode || !PUBLIC_ACCESS_EVENT_TYPES.has(record.eventType as AccessEvent['eventType'])) {
      return null;
    }

    const details = safeParseJson<Record<string, unknown>>(record.details, {});

    return {
      id: record.id,
      lockId: this.findLockId(record.accessCode.propertyId, record.accessCode.lockProvider, details),
      eventType: record.eventType as AccessEvent['eventType'],
      accessCodeId: record.accessCode.codeType === SYSTEM_CODE_TYPE ? undefined : record.accessCodeId,
      guestName: typeof details.guestName === 'string' ? details.guestName : undefined,
      timestamp: record.timestamp.toISOString(),
      details:
        typeof details.details === 'string'
          ? details.details
          : typeof details.message === 'string'
            ? details.message
            : undefined,
    };
  }

  private async ensureSystemAccessCode(lock: SmartLock): Promise<string | null> {
    try {
      const existing = await prisma.accessCode.findFirst({
        where: {
          propertyId: lock.propertyId,
          codeType: SYSTEM_CODE_TYPE,
          code: `system:${lock.id}`,
        },
      });

      if (existing) return existing.id;

      const created = await prisma.accessCode.create({
        data: {
          propertyId: lock.propertyId,
          bookingId: null,
          code: `system:${lock.id}`,
          codeType: SYSTEM_CODE_TYPE,
          lockProvider: lock.provider,
          status: 'active',
          startAt: new Date(),
          endAt: new Date('2999-12-31T23:59:59.999Z'),
        },
      });

      return created.id;
    } catch {
      return null;
    }
  }

  private async recordEvent(
    lockId: string,
    eventType: string,
    details?: string,
    accessCodeId?: string,
    guestName?: string
  ): Promise<void> {
    try {
      const lock = this.getLock(lockId);
      if (!lock) return;

      const persistedAccessCodeId = accessCodeId ?? await this.ensureSystemAccessCode(lock);
      if (!persistedAccessCodeId) return;

      await prisma.lockEvent.create({
        data: {
          accessCodeId: persistedAccessCodeId,
          eventType,
          details: JSON.stringify({
            lockId,
            ...(guestName ? { guestName } : {}),
            ...(details ? { details } : {}),
          }),
          timestamp: new Date(),
        },
      });
    } catch {
      // Ignore event persistence failures and keep lock operations responsive.
    }
  }

  // --- Lock Management ---

  addLock(lock: Omit<SmartLock, 'id' | 'status' | 'isOnline'>): SmartLock {
    const newLock: SmartLock = {
      ...lock,
      id: `lock_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      status: 'locked',
      isOnline: true,
    };
    this.locks.push(newLock);
    return newLock;
  }

  getLocks(propertyId?: string): SmartLock[] {
    if (propertyId) return this.locks.filter(lock => lock.propertyId === propertyId);
    return [...this.locks];
  }

  async lockDoor(lockId: string): Promise<boolean> {
    const lock = this.getLock(lockId);
    if (!lock) return false;
    const adapter = this.adapters.get(lock.provider);
    if (!adapter) return false;

    const success = await adapter.lock(lock.externalId);
    if (success) {
      lock.status = 'locked';
      lock.lastActivityAt = new Date().toISOString();
      await this.recordEvent(lockId, 'lock');
    }
    return success;
  }

  async unlockDoor(lockId: string): Promise<boolean> {
    const lock = this.getLock(lockId);
    if (!lock) return false;
    const adapter = this.adapters.get(lock.provider);
    if (!adapter) return false;

    const success = await adapter.unlock(lock.externalId);
    if (success) {
      lock.status = 'unlocked';
      lock.lastActivityAt = new Date().toISOString();
      await this.recordEvent(lockId, 'unlock');
    }
    return success;
  }

  // --- Access Code Lifecycle ---

  async generateAccessCode(
    lockId: string,
    bookingId: string,
    guestName: string,
    checkIn: string,
    checkOut: string
  ): Promise<AccessCode> {
    const validFrom = new Date(new Date(checkIn).getTime() - 60 * 60 * 1000).toISOString();
    const validUntil = new Date(new Date(checkOut).getTime() + 2 * 60 * 60 * 1000).toISOString();
    const fallbackCode: AccessCode = {
      id: `ac_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      lockId,
      bookingId,
      code: Math.floor(100000 + Math.random() * 900000).toString(),
      guestName,
      status: 'pending',
      validFrom,
      validUntil,
      createdAt: new Date().toISOString(),
      usageCount: 0,
    };

    const lock = this.getLock(lockId);
    if (!lock) return fallbackCode;

    try {
      const code = await this.generateUniqueCode();
      const record = await prisma.accessCode.create({
        data: {
          propertyId: lock.propertyId,
          bookingId,
          code,
          codeType: 'pin',
          lockProvider: lock.provider,
          status: 'pending',
          startAt: new Date(validFrom),
          endAt: new Date(validUntil),
        },
      });

      await prisma.lockEvent.create({
        data: {
          accessCodeId: record.id,
          eventType: 'code_created',
          details: JSON.stringify({ lockId, guestName }),
          timestamp: new Date(),
        },
      });

      return {
        id: record.id,
        lockId,
        bookingId,
        code,
        guestName,
        status: 'pending',
        validFrom,
        validUntil,
        createdAt: record.createdAt.toISOString(),
        usageCount: 0,
      };
    } catch {
      return fallbackCode;
    }
  }

  async activateAccessCode(codeId: string): Promise<boolean> {
    try {
      const record = await prisma.accessCode.findUnique({
        where: { id: codeId },
        include: {
          events: {
            orderBy: { timestamp: 'desc' },
          },
        },
      });
      if (!record || record.codeType === SYSTEM_CODE_TYPE) return false;

      const accessCode = this.mapAccessCodeRecord(record);
      const lock = this.getLock(accessCode.lockId);
      if (!lock) return false;

      const adapter = this.adapters.get(lock.provider);
      if (!adapter) return false;

      const success = await adapter.createAccessCode(lock.externalId, accessCode.code, accessCode.validFrom, accessCode.validUntil);
      if (success) {
        await prisma.accessCode.update({
          where: { id: codeId },
          data: { status: 'active' },
        });
        await prisma.lockEvent.create({
          data: {
            accessCodeId: codeId,
            eventType: 'code_activated',
            details: JSON.stringify({ lockId: accessCode.lockId, guestName: accessCode.guestName }),
            timestamp: new Date(),
          },
        });
      }
      return success;
    } catch {
      return false;
    }
  }

  async deactivateAccessCode(codeId: string): Promise<boolean> {
    try {
      const record = await prisma.accessCode.findUnique({
        where: { id: codeId },
        include: {
          events: {
            orderBy: { timestamp: 'desc' },
          },
        },
      });
      if (!record || record.codeType === SYSTEM_CODE_TYPE) return false;

      const accessCode = this.mapAccessCodeRecord(record);
      const lock = this.getLock(accessCode.lockId);
      if (!lock) return false;

      const adapter = this.adapters.get(lock.provider);
      if (!adapter) return false;

      const success = await adapter.revokeAccessCode(lock.externalId, accessCode.code);
      if (success) {
        await prisma.accessCode.update({
          where: { id: codeId },
          data: { status: 'revoked' },
        });
        await prisma.lockEvent.create({
          data: {
            accessCodeId: codeId,
            eventType: 'code_revoked',
            details: JSON.stringify({ lockId: accessCode.lockId, guestName: accessCode.guestName }),
            timestamp: new Date(),
          },
        });
      }
      return success;
    } catch {
      return false;
    }
  }

  async getAccessCodes(options?: { lockId?: string; bookingId?: string; status?: AccessCodeStatus }): Promise<AccessCode[]> {
    try {
      const records = await prisma.accessCode.findMany({
        where: {
          codeType: { not: SYSTEM_CODE_TYPE },
          ...(options?.bookingId ? { bookingId: options.bookingId } : {}),
          ...(options?.status ? { status: options.status } : {}),
        },
        include: {
          events: {
            orderBy: { timestamp: 'desc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      let result = records.map(record => this.mapAccessCodeRecord(record));
      if (options?.lockId) result = result.filter(code => code.lockId === options.lockId);
      return result;
    } catch {
      return [];
    }
  }

  // --- Access Events & Alerts ---

  async getAccessEvents(lockId?: string, limit: number = 50): Promise<AccessEvent[]> {
    try {
      const records = await prisma.lockEvent.findMany({
        include: {
          accessCode: true,
        },
        orderBy: { timestamp: 'desc' },
        take: Math.max(limit * 10, 100),
      });

      let events = records
        .map(record => this.mapAccessEventRecord(record))
        .filter((event): event is AccessEvent => !!event);

      if (lockId) events = events.filter(event => event.lockId === lockId);
      return events.slice(0, limit);
    } catch {
      return [];
    }
  }

  getAlerts(propertyId?: string, acknowledged?: boolean): LockAlert[] {
    let result = [...this.alerts];
    if (propertyId) result = result.filter(alert => alert.propertyId === propertyId);
    if (acknowledged !== undefined) result = result.filter(alert => alert.acknowledged === acknowledged);
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  acknowledgeAlert(alertId: string): boolean {
    const alert = this.alerts.find(existingAlert => existingAlert.id === alertId);
    if (!alert) return false;
    alert.acknowledged = true;
    return true;
  }

  // Check battery levels and generate alerts
  async checkBatteryLevels(): Promise<LockAlert[]> {
    const newAlerts: LockAlert[] = [];
    for (const lock of this.locks) {
      if (lock.batteryLevel <= 20) {
        const alert: LockAlert = {
          id: `alert_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          lockId: lock.id,
          propertyId: lock.propertyId,
          type: 'battery_low',
          severity: lock.batteryLevel <= 10 ? 'critical' : 'warning',
          message: `Batteria ${lock.name} al ${lock.batteryLevel}%`,
          acknowledged: false,
          createdAt: new Date().toISOString(),
        };
        this.alerts.push(alert);
        newAlerts.push(alert);
        await this.recordEvent(lock.id, 'battery_low', alert.message);
      }
    }
    return newAlerts;
  }

  // --- Helpers ---

  private async generateUniqueCode(): Promise<string> {
    // Generate a 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    try {
      const existing = await prisma.accessCode.count({
        where: {
          code,
          codeType: { not: SYSTEM_CODE_TYPE },
          status: 'active',
        },
      });

      if (existing > 0) {
        return this.generateUniqueCode();
      }
    } catch {
      return code;
    }

    return code;
  }

  async getStats(): Promise<{
    totalLocks: number;
    onlineLocks: number;
    activeCodes: number;
    unacknowledgedAlerts: number;
  }> {
    try {
      const activeCodes = await prisma.accessCode.count({
        where: {
          codeType: { not: SYSTEM_CODE_TYPE },
          status: 'active',
        },
      });

      return {
        totalLocks: this.locks.length,
        onlineLocks: this.locks.filter(lock => lock.isOnline).length,
        activeCodes,
        unacknowledgedAlerts: this.alerts.filter(alert => !alert.acknowledged).length,
      };
    } catch {
      return {
        totalLocks: this.locks.length,
        onlineLocks: this.locks.filter(lock => lock.isOnline).length,
        activeCodes: 0,
        unacknowledgedAlerts: this.alerts.filter(alert => !alert.acknowledged).length,
      };
    }
  }
}

// Singleton
const globalForLocks = globalThis as unknown as { smartLockManager: SmartLockManager | undefined };
export const smartLockManager = globalForLocks.smartLockManager ?? new SmartLockManager();
if (process.env.NODE_ENV !== 'production') {
  globalForLocks.smartLockManager = smartLockManager;
}

// Provider display info
export const LOCK_PROVIDER_INFO: Record<LockProvider, { name: string; icon: string; country: string }> = {
  nuki: { name: 'Nuki', icon: '🔐', country: 'EU/Italia' },
  yale: { name: 'Yale', icon: '🔒', country: 'Globale' },
  august: { name: 'August', icon: '🔓', country: 'USA/EU' },
  ttlock: { name: 'TTLock', icon: '🗝️', country: 'Globale' },
  generic: { name: 'Generico', icon: '🔑', country: '-' },
};

export const LOCK_STATUS_LABELS: Record<LockStatus, string> = {
  locked: 'Bloccata',
  unlocked: 'Sbloccata',
  jammed: 'Inceppata',
  offline: 'Offline',
  unknown: 'Sconosciuto',
};

export const LOCK_STATUS_COLORS: Record<LockStatus, string> = {
  locked: 'bg-green-100 text-green-700',
  unlocked: 'bg-yellow-100 text-yellow-700',
  jammed: 'bg-red-100 text-red-700',
  offline: 'bg-gray-100 text-gray-600',
  unknown: 'bg-gray-100 text-gray-500',
};
