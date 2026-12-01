'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useToastStore } from '@/store/toast.store';

export type AdminDataStatus = 'loading' | 'ready' | 'error';

export interface AdminData<T> {
  data: T | undefined;
  status: AdminDataStatus;
  error: unknown;
  /**
   * Refetch quietly after a mutation: the current rows stay on screen. If the
   * refetch fails, the status stays 'ready' with the existing data and an error
   * toast is shown; 'error' is reserved for the initial load and `retry`.
   */
  refresh: () => void;
  /** Refetch from the error state: shows the loading skeleton again. */
  retry: () => void;
}

/**
 * Loads one screen's data with explicit loading / ready / error states.
 * `loader` must be stable (module-level or useCallback) since a new identity refetches.
 */
export function useAdminData<T>(loader: () => Promise<T>): AdminData<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [status, setStatus] = useState<AdminDataStatus>('loading');
  const [error, setError] = useState<unknown>(null);
  const [version, setVersion] = useState(0);
  const addToast = useToastStore((s) => s.addToast);
  // Set by refresh() just before it bumps the version; read when the fetch settles.
  const quietRef = useRef(false);
  const hasDataRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const quiet = quietRef.current;
    quietRef.current = false;
    loader().then(
      (result) => {
        if (cancelled) return;
        hasDataRef.current = true;
        setData(result);
        setError(null);
        setStatus('ready');
      },
      (err: unknown) => {
        if (cancelled) return;
        if (quiet && hasDataRef.current) {
          // Keep what is on screen; a failed background refresh is not a page error.
          console.error('[admin] refresh failed:', err);
          addToast('Could not refresh the list. Showing the last loaded data.', 'error');
          return;
        }
        setError(err);
        setStatus('error');
      },
    );
    return () => {
      cancelled = true;
    };
    // addToast is a stable zustand action.
  }, [loader, version, addToast]);

  const refresh = useCallback(() => {
    quietRef.current = true;
    setVersion((v) => v + 1);
  }, []);
  const retry = useCallback(() => {
    quietRef.current = false;
    setStatus('loading');
    setVersion((v) => v + 1);
  }, []);

  return { data, status, error, refresh, retry };
}
