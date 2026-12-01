'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface LoadState<T> {
  data: T | null;
  isLoading: boolean;
  error: unknown;
  /** Run the loader again (for a Retry button or after a mutation). */
  reload: () => void;
}

/**
 * Load data on mount and whenever `enabled` flips on or `loader` changes (wrap the loader in
 * useCallback). Keeps loading, error and retry in one place for the account pages. Stale
 * responses are dropped. While `enabled` is false the state stays "loading".
 */
export function useLoad<T>(loader: () => Promise<T>, enabled = true): LoadState<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const id = ++latest.current;
    let cancelled = false;
    const current = () => !cancelled && id === latest.current;
    // Starts in a microtask so the state resets are not synchronous work inside the effect.
    (async () => {
      await Promise.resolve();
      if (!current()) return;
      setIsLoading(true);
      setError(null);
      try {
        const result = await loader();
        if (current()) setData(result);
      } catch (err) {
        if (current()) setError(err ?? new Error('load failed'));
      } finally {
        if (current()) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loader, enabled, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { data, isLoading, error, reload };
}
