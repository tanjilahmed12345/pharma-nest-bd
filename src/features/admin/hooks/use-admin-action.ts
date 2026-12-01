'use client';

import { useCallback, useRef, useState } from 'react';
import { useToastStore } from '@/store/toast.store';

export interface AdminActionMessages {
  success: string;
  /** Shown on failure. Keep it generic: raw error text can leak internals. */
  failure: string;
}

/**
 * Runs admin mutations with pending flags and a success or failure toast.
 * `run` resolves to true on success so callers can close dialogs or refresh.
 *
 * Pending state is a set of keys, so several actions can run at once (two row
 * buttons, a dialog confirm while a row toggle finishes) and each control keeps
 * its own spinner: one action finishing never clears another's. If the same key
 * is started twice, it stays pending until both calls settle.
 *
 * `key` identifies which control is busy; ask with `isPendingKey(key)`.
 */
export function useAdminAction() {
  const addToast = useToastStore((s) => s.addToast);
  const inFlight = useRef(new Map<string, number>());
  const [pendingKeys, setPendingKeys] = useState<ReadonlySet<string>>(() => new Set());

  const publish = useCallback(() => {
    setPendingKeys(new Set(inFlight.current.keys()));
  }, []);

  const run = useCallback(
    async (key: string, action: () => Promise<unknown>, messages: AdminActionMessages): Promise<boolean> => {
      inFlight.current.set(key, (inFlight.current.get(key) ?? 0) + 1);
      publish();
      try {
        await action();
        addToast(messages.success, 'success');
        return true;
      } catch (err) {
        console.error('[admin] action failed:', key, err);
        addToast(messages.failure, 'error');
        return false;
      } finally {
        const remaining = (inFlight.current.get(key) ?? 1) - 1;
        if (remaining > 0) inFlight.current.set(key, remaining);
        else inFlight.current.delete(key);
        publish();
      }
    },
    [addToast, publish],
  );

  const isPendingKey = useCallback((key: string) => pendingKeys.has(key), [pendingKeys]);

  return { run, pendingKeys, isPendingKey, isPending: pendingKeys.size > 0 };
}
