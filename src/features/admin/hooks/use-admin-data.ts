'use client';

import { useCallback, useEffect, useState } from 'react';

export type AdminDataStatus = 'loading' | 'ready' | 'error';

export interface AdminData<T> {
  data: T | undefined;
  status: AdminDataStatus;
  error: unknown;
  /** Refetch quietly after a mutation: the current rows stay on screen. */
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

  useEffect(() => {
    let cancelled = false;
    loader().then(
      (result) => {
        if (cancelled) return;
        setData(result);
        setError(null);
        setStatus('ready');
      },
      (err: unknown) => {
        if (cancelled) return;
        setError(err);
        setStatus('error');
      },
    );
    return () => {
      cancelled = true;
    };
  }, [loader, version]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const retry = useCallback(() => {
    setStatus('loading');
    setVersion((v) => v + 1);
  }, []);

  return { data, status, error, refresh, retry };
}
