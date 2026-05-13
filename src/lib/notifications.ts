// Feature 35: Unified Notification System
// In-app + push + email digest notifications across all features

import { prisma } from '@/lib/prisma';

export type NotificationChannel = 'in_app' | 'push' | 'email';
export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';
export type NotificationCategory =
  | 'booking'
  | 'cleaning'
  | 'compliance'
  | 'communication'
  | 'maintenance'
  | 'review'
  | 'inventory'
  | 'billing'
  | 'system';

export interface Notification {
  id: string;
  userId: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  body: string;
  actionUrl?: string;
  read: boolean;
  channels: NotificationChannel[];
  metadata?: Record<string, unknown>;
  createdAt: string;
  readAt?: string;
}

export interface NotificationPreference {
  category: NotificationCategory;
  channels: NotificationChannel[];
  enabled: boolean;
}

export interface NotificationStats {
  total: number;
  unread: number;
  byCategory: Record<NotificationCategory, number>;
  byPriority: Record<NotificationPriority, number>;
}

type PersistedNotification = {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  priority: string;
  readAt: Date | null;
  actionUrl: string | null;
  metadata: string;
  createdAt: Date;
  updatedAt: Date;
};

type StoredNotificationMetadata = {
  category?: NotificationCategory;
  channels?: NotificationChannel[];
  metadata?: Record<string, unknown>;
};

const PREFERENCE_RECORD_TITLE = '__notification_preferences__';

function safeParseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function cloneDefaultPreferences(): NotificationPreference[] {
  return DEFAULT_PREFERENCES.map(pref => ({
    ...pref,
    channels: [...pref.channels],
  }));
}

function normalizeCategory(value: string | undefined): NotificationCategory {
  return (Object.keys(CATEGORY_LABELS) as NotificationCategory[]).includes(value as NotificationCategory)
    ? (value as NotificationCategory)
    : 'system';
}

function normalizePriority(value: string | undefined): NotificationPriority {
  return (['low', 'normal', 'high', 'urgent'] as NotificationPriority[]).includes(value as NotificationPriority)
    ? (value as NotificationPriority)
    : 'normal';
}

function normalizeChannels(channels: unknown): NotificationChannel[] {
  const validChannels = ['in_app', 'push', 'email'] as NotificationChannel[];
  return Array.isArray(channels)
    ? channels.filter((channel): channel is NotificationChannel => validChannels.includes(channel as NotificationChannel))
    : ['in_app'];
}

function inferNotificationType(notification: Omit<Notification, 'id' | 'read' | 'createdAt'>): string {
  if (notification.actionUrl) return 'action';
  if (notification.priority === 'urgent') return 'warning';
  return 'info';
}

function mapNotificationRecord(record: PersistedNotification): Notification {
  const parsedMetadata = safeParseJson<StoredNotificationMetadata>(record.metadata, {});

  return {
    id: record.id,
    userId: record.userId,
    category: normalizeCategory(parsedMetadata.category),
    priority: normalizePriority(record.priority),
    title: record.title,
    body: record.body,
    actionUrl: record.actionUrl ?? undefined,
    read: !!record.readAt,
    channels: normalizeChannels(parsedMetadata.channels),
    metadata: parsedMetadata.metadata,
    createdAt: record.createdAt.toISOString(),
    readAt: record.readAt?.toISOString(),
  };
}

// Default notification preferences
export const DEFAULT_PREFERENCES: NotificationPreference[] = [
  { category: 'booking', channels: ['in_app', 'push', 'email'], enabled: true },
  { category: 'cleaning', channels: ['in_app', 'push'], enabled: true },
  { category: 'compliance', channels: ['in_app', 'push', 'email'], enabled: true },
  { category: 'communication', channels: ['in_app'], enabled: true },
  { category: 'maintenance', channels: ['in_app', 'push'], enabled: true },
  { category: 'review', channels: ['in_app', 'email'], enabled: true },
  { category: 'inventory', channels: ['in_app'], enabled: true },
  { category: 'billing', channels: ['in_app', 'email'], enabled: true },
  { category: 'system', channels: ['in_app'], enabled: true },
];

// Category labels in Italian
export const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  booking: 'Prenotazioni',
  cleaning: 'Pulizie',
  compliance: 'Compliance',
  communication: 'Comunicazioni',
  maintenance: 'Manutenzione',
  review: 'Recensioni',
  inventory: 'Scorte',
  billing: 'Fatturazione',
  system: 'Sistema',
};

export const CATEGORY_ICONS: Record<NotificationCategory, string> = {
  booking: '📅',
  cleaning: '🧹',
  compliance: '✅',
  communication: '💬',
  maintenance: '🔧',
  review: '⭐',
  inventory: '📦',
  billing: '💳',
  system: '⚙️',
};

export class NotificationService {
  async send(notification: Omit<Notification, 'id' | 'read' | 'createdAt'>): Promise<Notification> {
    const fullNotification: Notification = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      read: false,
      createdAt: new Date().toISOString(),
    };

    const userPrefs = await this.getPreferences(notification.userId);
    const categoryPref = userPrefs.find(p => p.category === notification.category);
    if (categoryPref && !categoryPref.enabled) {
      return fullNotification;
    }

    try {
      const record = await prisma.notification.create({
        data: {
          userId: notification.userId,
          type: inferNotificationType(notification),
          title: notification.title,
          body: notification.body,
          priority: notification.priority,
          actionUrl: notification.actionUrl,
          metadata: JSON.stringify({
            category: notification.category,
            channels: notification.channels,
            metadata: notification.metadata ?? {},
          }),
        },
      });

      return mapNotificationRecord(record);
    } catch {
      return fullNotification;
    }
  }

  async getForUser(userId: string, options?: {
    unreadOnly?: boolean;
    category?: NotificationCategory;
    limit?: number;
  }): Promise<Notification[]> {
    try {
      const records = await prisma.notification.findMany({
        where: {
          userId,
          title: { not: PREFERENCE_RECORD_TITLE },
          ...(options?.unreadOnly ? { readAt: null } : {}),
        },
        orderBy: { createdAt: 'desc' },
      });

      let notifications = records.map(mapNotificationRecord);
      if (options?.category) {
        notifications = notifications.filter(notification => notification.category === options.category);
      }
      if (options?.limit) {
        notifications = notifications.slice(0, options.limit);
      }

      return notifications;
    } catch {
      return [];
    }
  }

  async markAsRead(userId: string, notificationId: string): Promise<boolean> {
    try {
      const result = await prisma.notification.updateMany({
        where: {
          id: notificationId,
          userId,
          title: { not: PREFERENCE_RECORD_TITLE },
        },
        data: {
          readAt: new Date(),
        },
      });

      return result.count > 0;
    } catch {
      return false;
    }
  }

  async markAllAsRead(userId: string): Promise<number> {
    try {
      const result = await prisma.notification.updateMany({
        where: {
          userId,
          readAt: null,
          title: { not: PREFERENCE_RECORD_TITLE },
        },
        data: {
          readAt: new Date(),
        },
      });

      return result.count;
    } catch {
      return 0;
    }
  }

  async getStats(userId: string): Promise<NotificationStats> {
    try {
      const records = await prisma.notification.findMany({
        where: {
          userId,
          title: { not: PREFERENCE_RECORD_TITLE },
        },
        orderBy: { createdAt: 'desc' },
      });

      const notifications = records.map(mapNotificationRecord);
      const byCategory = {} as Record<NotificationCategory, number>;
      const byPriority = {} as Record<NotificationPriority, number>;

      for (const cat of Object.keys(CATEGORY_LABELS) as NotificationCategory[]) {
        byCategory[cat] = notifications.filter(notification => notification.category === cat && !notification.read).length;
      }
      for (const pri of ['low', 'normal', 'high', 'urgent'] as NotificationPriority[]) {
        byPriority[pri] = notifications.filter(notification => notification.priority === pri && !notification.read).length;
      }

      return {
        total: notifications.length,
        unread: notifications.filter(notification => !notification.read).length,
        byCategory,
        byPriority,
      };
    } catch {
      const emptyCategory = {} as Record<NotificationCategory, number>;
      const emptyPriority = {} as Record<NotificationPriority, number>;
      for (const cat of Object.keys(CATEGORY_LABELS) as NotificationCategory[]) {
        emptyCategory[cat] = 0;
      }
      for (const pri of ['low', 'normal', 'high', 'urgent'] as NotificationPriority[]) {
        emptyPriority[pri] = 0;
      }

      return {
        total: 0,
        unread: 0,
        byCategory: emptyCategory,
        byPriority: emptyPriority,
      };
    }
  }

  async getPreferences(userId: string): Promise<NotificationPreference[]> {
    try {
      const record = await prisma.notification.findFirst({
        where: {
          userId,
          title: PREFERENCE_RECORD_TITLE,
        },
        orderBy: { updatedAt: 'desc' },
      });

      if (!record) {
        return cloneDefaultPreferences();
      }

      const metadata = safeParseJson<{ preferences?: NotificationPreference[] }>(record.metadata, {});
      if (!metadata.preferences?.length) {
        return cloneDefaultPreferences();
      }

      return metadata.preferences.map(preference => ({
        ...preference,
        channels: normalizeChannels(preference.channels),
      }));
    } catch {
      return cloneDefaultPreferences();
    }
  }

  async updatePreference(
    userId: string,
    category: NotificationCategory,
    update: Partial<NotificationPreference>
  ): Promise<void> {
    try {
      const userPrefs = await this.getPreferences(userId);
      const idx = userPrefs.findIndex(preference => preference.category === category);
      if (idx >= 0) {
        userPrefs[idx] = {
          ...userPrefs[idx],
          ...update,
          channels: update.channels ? normalizeChannels(update.channels) : userPrefs[idx].channels,
        };
      }

      const existing = await prisma.notification.findFirst({
        where: {
          userId,
          title: PREFERENCE_RECORD_TITLE,
        },
        orderBy: { updatedAt: 'desc' },
      });

      const metadata = JSON.stringify({ preferences: userPrefs });
      if (existing) {
        await prisma.notification.update({
          where: { id: existing.id },
          data: {
            metadata,
            body: 'notification-preferences',
          },
        });
      } else {
        await prisma.notification.create({
          data: {
            userId,
            type: 'info',
            title: PREFERENCE_RECORD_TITLE,
            body: 'notification-preferences',
            priority: 'low',
            metadata,
          },
        });
      }
    } catch {
      // Ignore preference persistence failures and fall back to defaults.
    }
  }
}

// Singleton
const globalForNotifs = globalThis as unknown as { notificationService: NotificationService | undefined };
export const notificationService = globalForNotifs.notificationService ?? new NotificationService();
if (process.env.NODE_ENV !== 'production') {
  globalForNotifs.notificationService = notificationService;
}

// --- Helper: Create common notification types ---

export async function notifyNewBooking(userId: string, guestName: string, propertyName: string, dates: string): Promise<Notification> {
  return notificationService.send({
    userId,
    category: 'booking',
    priority: 'high',
    title: 'Nuova prenotazione',
    body: `${guestName} ha prenotato ${propertyName} per ${dates}`,
    actionUrl: '/dashboard/lifecycle',
    channels: ['in_app', 'push', 'email'],
  });
}

export async function notifyCleaningAssigned(userId: string, propertyName: string, date: string): Promise<Notification> {
  return notificationService.send({
    userId,
    category: 'cleaning',
    priority: 'normal',
    title: 'Pulizia assegnata',
    body: `Pulizia programmata per ${propertyName} il ${date}`,
    actionUrl: '/dashboard/cleaning',
    channels: ['in_app', 'push'],
  });
}

export async function notifyComplianceDeadline(userId: string, type: string, dueDate: string): Promise<Notification> {
  return notificationService.send({
    userId,
    category: 'compliance',
    priority: 'urgent',
    title: 'Scadenza compliance',
    body: `${type} in scadenza il ${dueDate}`,
    actionUrl: '/dashboard/compliance',
    channels: ['in_app', 'push', 'email'],
  });
}

export async function notifyMaintenanceIssue(userId: string, propertyName: string, issue: string): Promise<Notification> {
  return notificationService.send({
    userId,
    category: 'maintenance',
    priority: 'high',
    title: 'Problema manutenzione',
    body: `${propertyName}: ${issue}`,
    actionUrl: '/dashboard/maintenance',
    channels: ['in_app', 'push'],
  });
}

export async function notifyNewReview(userId: string, propertyName: string, rating: number): Promise<Notification> {
  return notificationService.send({
    userId,
    category: 'review',
    priority: 'normal',
    title: 'Nuova recensione',
    body: `${propertyName} ha ricevuto una recensione ${rating}/5`,
    actionUrl: '/dashboard/reviews',
    channels: ['in_app', 'email'],
  });
}

export async function notifyLowInventory(userId: string, itemName: string, propertyName: string): Promise<Notification> {
  return notificationService.send({
    userId,
    category: 'inventory',
    priority: 'normal',
    title: 'Scorte in esaurimento',
    body: `${itemName} è in esaurimento per ${propertyName}`,
    actionUrl: '/dashboard/inventory',
    channels: ['in_app'],
  });
}
