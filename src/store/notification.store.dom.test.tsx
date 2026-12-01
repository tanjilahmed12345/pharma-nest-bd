import { beforeEach, describe, expect, it } from 'vitest';
import { useNotificationStore } from './notification.store';
import { useLanguageStore } from './language.store';
import { STORAGE_KEYS } from '@/lib/storage/storage-keys';
import { createRefillReminder, type RefillReminder } from '@/lib/orders/refill';
import type { OrderItem } from '@/types';

const item = { productName: 'Napa 500', packSize: '10 tablets/strip' } as OrderItem;
const order = (id: string) => ({ id, orderNumber: `PN-${id}` });
const reminder = (id: string, days: number, at: Date): RefillReminder => createRefillReminder(order(id), [item], days, at);

beforeEach(() => {
  localStorage.clear();
  useLanguageStore.setState({ locale: 'en' });
  useNotificationStore.setState({ notifications: [], refillReminders: [] });
});

describe('refill reminders in the notification store', () => {
  it('schedules one reminder per order and replaces an earlier one', () => {
    const { scheduleRefillReminder } = useNotificationStore.getState();
    scheduleRefillReminder(reminder('a', 7, new Date('2026-01-01T00:00:00Z')));
    scheduleRefillReminder(reminder('a', 30, new Date('2026-01-01T00:00:00Z')));
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.REFILL_REMINDERS)!) as RefillReminder[];
    expect(saved).toHaveLength(1);
    expect(saved[0].days).toBe(30);
  });

  it('can be cancelled', () => {
    const s = useNotificationStore.getState();
    s.scheduleRefillReminder(reminder('a', 7, new Date()));
    s.cancelRefillReminder('a');
    expect(useNotificationStore.getState().refillReminders).toEqual([]);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.REFILL_REMINDERS)!)).toEqual([]);
  });

  it('fires only due reminders into the notification list and keeps the rest', () => {
    const s = useNotificationStore.getState();
    s.scheduleRefillReminder(reminder('due', 7, new Date('2026-01-01T00:00:00Z'))); // due 8 Jan
    s.scheduleRefillReminder(reminder('later', 30, new Date('2026-01-01T00:00:00Z'))); // due 31 Jan
    const fired = useNotificationStore.getState().fireDueRefillReminders(new Date('2026-01-10T00:00:00Z'));

    expect(fired).toBe(1);
    const state = useNotificationStore.getState();
    expect(state.notifications).toHaveLength(1);
    expect(state.notifications[0]).toMatchObject({
      type: 'reminder',
      href: '/account/orders/due',
      isRead: false,
      title: 'Time to reorder?',
    });
    expect(state.notifications[0].message).toContain('Napa 500');
    expect(state.notifications[0].message).toContain('PN-due');
    expect(state.refillReminders.map((r) => r.orderId)).toEqual(['later']);
    expect(state.unreadCount()).toBe(1);
  });

  it('does not fire the same reminder twice', () => {
    const s = useNotificationStore.getState();
    s.scheduleRefillReminder(reminder('a', 7, new Date('2026-01-01T00:00:00Z')));
    const now = new Date('2026-02-01T00:00:00Z');
    expect(useNotificationStore.getState().fireDueRefillReminders(now)).toBe(1);
    expect(useNotificationStore.getState().fireDueRefillReminders(now)).toBe(0);
    expect(useNotificationStore.getState().notifications).toHaveLength(1);
  });

  it('turns a reminder that came due while the app was closed into a notification on load', () => {
    const past = reminder('a', 7, new Date(Date.now() - 20 * 24 * 60 * 60 * 1000));
    localStorage.setItem(STORAGE_KEYS.REFILL_REMINDERS, JSON.stringify([past]));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify([]));

    useNotificationStore.getState().loadNotifications();

    const state = useNotificationStore.getState();
    expect(state.notifications.map((n) => n.type)).toEqual(['reminder']);
    expect(state.refillReminders).toEqual([]);
  });

  it('writes the notification in the current language', () => {
    useLanguageStore.setState({ locale: 'bn' });
    const s = useNotificationStore.getState();
    s.scheduleRefillReminder(reminder('a', 7, new Date('2026-01-01T00:00:00Z')));
    useNotificationStore.getState().fireDueRefillReminders(new Date('2026-02-01T00:00:00Z'));
    expect(useNotificationStore.getState().notifications[0].title).toBe('আবার অর্ডার করার সময় হয়েছে?');
  });
});
