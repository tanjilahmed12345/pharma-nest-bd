import { create } from 'zustand';
import { Notification } from '@/types';
import { storage } from '@/lib/storage/local-storage';
import { STORAGE_KEYS } from '@/lib/storage/storage-keys';
import { generateId, nowISO } from '@/lib/utils';
import { partitionDueReminders, summarizeNames, type RefillReminder } from '@/lib/orders/refill';
import { interpolate } from '@/lib/i18n/format';
import { t } from '@/lib/i18n/translations';
import { useLanguageStore } from '@/store/language.store';

interface NotificationState {
  notifications: Notification[];
  refillReminders: RefillReminder[];
  isDrawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  /** Loads saved notifications and reminders, then turns any reminder that is due into a notification. */
  loadNotifications: () => void;
  addNotification: (data: Omit<Notification, 'id' | 'isRead' | 'createdAt'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
  unreadCount: () => number;
  /** One reminder per order: scheduling again replaces the earlier one. */
  scheduleRefillReminder: (reminder: RefillReminder) => void;
  cancelRefillReminder: (orderId: string) => void;
  /** Moves due reminders into the notification list. Returns how many fired. */
  fireDueRefillReminders: (now?: Date) => number;
}

function refillNotificationText(reminder: RefillReminder) {
  const locale = useLanguageStore.getState().locale;
  const { shown, more } = summarizeNames(reminder.productNames);
  const names = shown.join(', ');
  const list = more > 0 ? `${names} ${interpolate(t('refill.andMore', locale), { n: more })}` : names;
  return {
    title: t('refill.notifTitle', locale),
    message: interpolate(t('refill.notifMessage', locale), { items: list, order: reminder.orderNumber }),
  };
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  refillReminders: [],
  isDrawerOpen: false,

  setDrawerOpen: (open) => set({ isDrawerOpen: open }),

  loadNotifications: () => {
    const saved = storage.get<Notification[]>(STORAGE_KEYS.NOTIFICATIONS) || [];
    const reminders = storage.get<RefillReminder[]>(STORAGE_KEYS.REFILL_REMINDERS) || [];
    set({ notifications: saved, refillReminders: Array.isArray(reminders) ? reminders : [] });
    get().fireDueRefillReminders();
  },

  addNotification: (data) => {
    const notification: Notification = {
      id: `notif-${generateId()}`,
      ...data,
      isRead: false,
      createdAt: nowISO(),
    };
    const updated = [notification, ...get().notifications];
    storage.set(STORAGE_KEYS.NOTIFICATIONS, updated);
    set({ notifications: updated });
  },

  markAsRead: (id) => {
    const updated = get().notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n
    );
    storage.set(STORAGE_KEYS.NOTIFICATIONS, updated);
    set({ notifications: updated });
  },

  markAllAsRead: () => {
    const updated = get().notifications.map((n) => ({ ...n, isRead: true }));
    storage.set(STORAGE_KEYS.NOTIFICATIONS, updated);
    set({ notifications: updated });
  },

  clearAll: () => {
    storage.set(STORAGE_KEYS.NOTIFICATIONS, []);
    set({ notifications: [] });
  },

  unreadCount: () => get().notifications.filter((n) => !n.isRead).length,

  scheduleRefillReminder: (reminder) => {
    const updated = [...get().refillReminders.filter((r) => r.orderId !== reminder.orderId), reminder];
    storage.set(STORAGE_KEYS.REFILL_REMINDERS, updated);
    set({ refillReminders: updated });
  },

  cancelRefillReminder: (orderId) => {
    const updated = get().refillReminders.filter((r) => r.orderId !== orderId);
    storage.set(STORAGE_KEYS.REFILL_REMINDERS, updated);
    set({ refillReminders: updated });
  },

  fireDueRefillReminders: (now = new Date()) => {
    const { due, pending } = partitionDueReminders(get().refillReminders, now);
    if (due.length === 0) return 0;

    const known = new Set(get().notifications.map((n) => n.id));
    const fresh: Notification[] = due
      .filter((r) => !known.has(`notif-${r.id}`))
      .map((r) => ({
        id: `notif-${r.id}`,
        type: 'reminder' as const,
        ...refillNotificationText(r),
        href: `/account/orders/${r.orderId}`,
        isRead: false,
        createdAt: now.toISOString(),
      }));

    const notifications = [...fresh, ...get().notifications];
    storage.set(STORAGE_KEYS.NOTIFICATIONS, notifications);
    storage.set(STORAGE_KEYS.REFILL_REMINDERS, pending);
    set({ notifications, refillReminders: pending });
    return fresh.length;
  },
}));
