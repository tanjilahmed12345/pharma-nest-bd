'use client';

import { useCallback, useState } from 'react';
import { useToastStore } from '@/store/toast.store';

export interface AdminActionMessages {
  success: string;
  /** Shown on failure. Keep it generic: raw error text can leak internals. */
  failure: string;
}

/**
 * Runs one admin mutation with a pending flag and a success or failure toast.
 * Resolves to true on success so callers can close dialogs or refresh.
 * `pendingKey` identifies which control is busy when several share a screen.
 */
export function useAdminAction() {
  const addToast = useToastStore((s) => s.addToast);
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  const run = useCallback(
    async (key: string, action: () => Promise<unknown>, messages: AdminActionMessages): Promise<boolean> => {
      setPendingKey(key);
      try {
        await action();
        addToast(messages.success, 'success');
        return true;
      } catch (err) {
        console.error('[admin] action failed:', key, err);
        addToast(messages.failure, 'error');
        return false;
      } finally {
        setPendingKey(null);
      }
    },
    [addToast],
  );

  return { run, pendingKey, isPending: pendingKey !== null };
}
