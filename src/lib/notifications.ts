// Feature 35: Unified Notification System
// In-app + push + email digest notifications across all features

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

// In-memory notification store (in production: database table)
const notifications: Notification[] = [];
const preferences = new Map<string, NotificationPreference[]>();

export class NotificationService {
  send(notification: Omit<Notification, 'id' | 'read' | 'createdAt'>): Notification {
    const fullNotification: Notification = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      read: false,
      createdAt: new Date().toISOString(),
    };

    // Check user preferences
    const userPrefs = this.getPreferences(notification.userId);
    const categoryPref = userPrefs.find(p => p.category === notification.category);
    if (categoryPref && !categoryPref.enabled) {
      return fullNotification; // Silently skip disabled categories
    }

    notifications.push(fullNotification);

    // In production: send push via web-push, email via Resend
    return fullNotification;
  }

  getForUser(userId: string, options?: {
    unreadOnly?: boolean;
    category?: NotificationCategory;
    limit?: number;
  }): Notification[] {
    let result = notifications.filter(n => n.userId === userId);

    if (options?.unreadOnly) {
      result = result.filter(n => !n.read);
    }
    if (options?.category) {
      result = result.filter(n => n.category === options.category);
    }

    result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (options?.limit) {
      result = result.slice(0, options.limit);
    }

    return result;
  }

  markAsRead(notificationId: string): boolean {
    const notif = notifications.find(n => n.id === notificationId);
    if (!notif) return false;
    notif.read = true;
    notif.readAt = new Date().toISOString();
    return true;
  }

  markAllAsRead(userId: string): number {
    let count = 0;
    notifications.forEach(n => {
      if (n.userId === userId && !n.read) {
        n.read = true;
        n.readAt = new Date().toISOString();
        count++;
      }
    });
    return count;
  }

  getStats(userId: string): NotificationStats {
    const userNotifs = notifications.filter(n => n.userId === userId);
    const byCategory = {} as Record<NotificationCategory, number>;
    const byPriority = {} as Record<NotificationPriority, number>;

    for (const cat of Object.keys(CATEGORY_LABELS) as NotificationCategory[]) {
      byCategory[cat] = userNotifs.filter(n => n.category === cat && !n.read).length;
    }
    for (const pri of ['low', 'normal', 'high', 'urgent'] as NotificationPriority[]) {
      byPriority[pri] = userNotifs.filter(n => n.priority === pri && !n.read).length;
    }

    return {
      total: userNotifs.length,
      unread: userNotifs.filter(n => !n.read).length,
      byCategory,
      byPriority,
    };
  }

  getPreferences(userId: string): NotificationPreference[] {
    return preferences.get(userId) ?? [...DEFAULT_PREFERENCES];
  }

  updatePreference(userId: string, category: NotificationCategory, update: Partial<NotificationPreference>): void {
    const userPrefs = this.getPreferences(userId);
    const idx = userPrefs.findIndex(p => p.category === category);
    if (idx >= 0) {
      userPrefs[idx] = { ...userPrefs[idx], ...update };
    }
    preferences.set(userId, userPrefs);
  }
}

// Singleton
const globalForNotifs = globalThis as unknown as { notificationService: NotificationService | undefined };
export const notificationService = globalForNotifs.notificationService ?? new NotificationService();
if (process.env.NODE_ENV !== 'production') {
  globalForNotifs.notificationService = notificationService;
}

// --- Helper: Create common notification types ---

export function notifyNewBooking(userId: string, guestName: string, propertyName: string, dates: string): Notification {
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

export function notifyCleaningAssigned(userId: string, propertyName: string, date: string): Notification {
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

export function notifyComplianceDeadline(userId: string, type: string, dueDate: string): Notification {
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

export function notifyMaintenanceIssue(userId: string, propertyName: string, issue: string): Notification {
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

export function notifyNewReview(userId: string, propertyName: string, rating: number): Notification {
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

export function notifyLowInventory(userId: string, itemName: string, propertyName: string): Notification {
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
