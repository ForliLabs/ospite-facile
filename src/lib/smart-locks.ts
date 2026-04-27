// Feature 38: Smart Lock & IoT Access Management
// Integration with smart lock providers (Nuki, Yale, TTLock) for automated guest access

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
  private accessCodes: AccessCode[] = [];
  private accessEvents: AccessEvent[] = [];
  private alerts: LockAlert[] = [];

  constructor() {
    this.adapters.set('nuki', new NukiAdapter());
    this.adapters.set('ttlock', new TTLockAdapter());
  }

  registerAdapter(adapter: LockProviderAdapter): void {
    this.adapters.set(adapter.provider, adapter);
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
    if (propertyId) return this.locks.filter(l => l.propertyId === propertyId);
    return [...this.locks];
  }

  async lockDoor(lockId: string): Promise<boolean> {
    const lock = this.locks.find(l => l.id === lockId);
    if (!lock) return false;
    const adapter = this.adapters.get(lock.provider);
    if (!adapter) return false;

    const success = await adapter.lock(lock.externalId);
    if (success) {
      lock.status = 'locked';
      lock.lastActivityAt = new Date().toISOString();
      this.recordEvent(lockId, 'lock');
    }
    return success;
  }

  async unlockDoor(lockId: string): Promise<boolean> {
    const lock = this.locks.find(l => l.id === lockId);
    if (!lock) return false;
    const adapter = this.adapters.get(lock.provider);
    if (!adapter) return false;

    const success = await adapter.unlock(lock.externalId);
    if (success) {
      lock.status = 'unlocked';
      lock.lastActivityAt = new Date().toISOString();
      this.recordEvent(lockId, 'unlock');
    }
    return success;
  }

  // --- Access Code Lifecycle ---

  generateAccessCode(
    lockId: string,
    bookingId: string,
    guestName: string,
    checkIn: string,
    checkOut: string
  ): AccessCode {
    const code = this.generateUniqueCode();
    const accessCode: AccessCode = {
      id: `ac_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      lockId,
      bookingId,
      code,
      guestName,
      status: 'pending',
      validFrom: new Date(new Date(checkIn).getTime() - 60 * 60 * 1000).toISOString(), // 1h before check-in
      validUntil: new Date(new Date(checkOut).getTime() + 2 * 60 * 60 * 1000).toISOString(), // 2h after checkout
      createdAt: new Date().toISOString(),
      usageCount: 0,
    };

    this.accessCodes.push(accessCode);
    return accessCode;
  }

  async activateAccessCode(codeId: string): Promise<boolean> {
    const ac = this.accessCodes.find(c => c.id === codeId);
    if (!ac) return false;

    const lock = this.locks.find(l => l.id === ac.lockId);
    if (!lock) return false;

    const adapter = this.adapters.get(lock.provider);
    if (!adapter) return false;

    const success = await adapter.createAccessCode(lock.externalId, ac.code, ac.validFrom, ac.validUntil);
    if (success) {
      ac.status = 'active';
      ac.activatedAt = new Date().toISOString();
    }
    return success;
  }

  async deactivateAccessCode(codeId: string): Promise<boolean> {
    const ac = this.accessCodes.find(c => c.id === codeId);
    if (!ac) return false;

    const lock = this.locks.find(l => l.id === ac.lockId);
    if (!lock) return false;

    const adapter = this.adapters.get(lock.provider);
    if (!adapter) return false;

    const success = await adapter.revokeAccessCode(lock.externalId, ac.code);
    if (success) {
      ac.status = 'revoked';
      ac.deactivatedAt = new Date().toISOString();
    }
    return success;
  }

  getAccessCodes(options?: { lockId?: string; bookingId?: string; status?: AccessCodeStatus }): AccessCode[] {
    let result = [...this.accessCodes];
    if (options?.lockId) result = result.filter(c => c.lockId === options.lockId);
    if (options?.bookingId) result = result.filter(c => c.bookingId === options.bookingId);
    if (options?.status) result = result.filter(c => c.status === options.status);
    return result;
  }

  // --- Access Events & Alerts ---

  private recordEvent(lockId: string, eventType: AccessEvent['eventType'], details?: string): void {
    this.accessEvents.push({
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      lockId,
      eventType,
      timestamp: new Date().toISOString(),
      details,
    });
  }

  getAccessEvents(lockId?: string, limit: number = 50): AccessEvent[] {
    let events = [...this.accessEvents];
    if (lockId) events = events.filter(e => e.lockId === lockId);
    return events
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  getAlerts(propertyId?: string, acknowledged?: boolean): LockAlert[] {
    let result = [...this.alerts];
    if (propertyId) result = result.filter(a => a.propertyId === propertyId);
    if (acknowledged !== undefined) result = result.filter(a => a.acknowledged === acknowledged);
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  acknowledgeAlert(alertId: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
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
      }
    }
    return newAlerts;
  }

  // --- Helpers ---

  private generateUniqueCode(): string {
    // Generate a 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    // Ensure uniqueness
    if (this.accessCodes.some(c => c.code === code && c.status === 'active')) {
      return this.generateUniqueCode();
    }
    return code;
  }

  getStats(): {
    totalLocks: number;
    onlineLocks: number;
    activeCodes: number;
    unacknowledgedAlerts: number;
  } {
    return {
      totalLocks: this.locks.length,
      onlineLocks: this.locks.filter(l => l.isOnline).length,
      activeCodes: this.accessCodes.filter(c => c.status === 'active').length,
      unacknowledgedAlerts: this.alerts.filter(a => !a.acknowledged).length,
    };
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
