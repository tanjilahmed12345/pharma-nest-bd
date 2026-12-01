import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useToastStore } from '@/store/toast.store';
import { useAdminAction } from './use-admin-action';

const messages = { success: 'Saved', failure: 'Could not save' };

function deferred() {
  let resolve!: () => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useAdminAction', () => {
  beforeEach(() => {
    useToastStore.setState({ toasts: [] });
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('marks a key pending while the action runs, then clears it and toasts success', async () => {
    const { result } = renderHook(() => useAdminAction());
    const d = deferred();

    let outcome!: Promise<boolean>;
    act(() => {
      outcome = result.current.run('save', () => d.promise, messages);
    });
    expect(result.current.isPendingKey('save')).toBe(true);
    expect(result.current.isPending).toBe(true);

    await act(async () => {
      d.resolve();
      await outcome;
    });
    expect(await outcome).toBe(true);
    expect(result.current.isPendingKey('save')).toBe(false);
    expect(result.current.isPending).toBe(false);
    expect(useToastStore.getState().toasts.map((t) => [t.message, t.type])).toEqual([['Saved', 'success']]);
  });

  it('keeps each concurrent action pending until its own call settles', async () => {
    const { result } = renderHook(() => useAdminAction());
    const first = deferred();
    const second = deferred();

    let firstOutcome!: Promise<boolean>;
    let secondOutcome!: Promise<boolean>;
    act(() => {
      firstOutcome = result.current.run('active:p1', () => first.promise, messages);
      secondOutcome = result.current.run('featured:p2', () => second.promise, messages);
    });
    expect(result.current.isPendingKey('active:p1')).toBe(true);
    expect(result.current.isPendingKey('featured:p2')).toBe(true);
    expect([...result.current.pendingKeys].sort()).toEqual(['active:p1', 'featured:p2']);

    // The first finishes: only its spinner goes away.
    await act(async () => {
      first.resolve();
      await firstOutcome;
    });
    expect(result.current.isPendingKey('active:p1')).toBe(false);
    expect(result.current.isPendingKey('featured:p2')).toBe(true);
    expect(result.current.isPending).toBe(true);

    await act(async () => {
      second.resolve();
      await secondOutcome;
    });
    expect(result.current.isPending).toBe(false);
  });

  it('keeps a key pending until every overlapping call with that key settles', async () => {
    const { result } = renderHook(() => useAdminAction());
    const first = deferred();
    const second = deferred();

    let firstOutcome!: Promise<boolean>;
    let secondOutcome!: Promise<boolean>;
    act(() => {
      firstOutcome = result.current.run('save', () => first.promise, messages);
      secondOutcome = result.current.run('save', () => second.promise, messages);
    });

    await act(async () => {
      first.resolve();
      await firstOutcome;
    });
    expect(result.current.isPendingKey('save')).toBe(true);

    await act(async () => {
      second.resolve();
      await secondOutcome;
    });
    expect(result.current.isPendingKey('save')).toBe(false);
  });

  it('a failing action resolves false, shows the generic failure toast and clears only its key', async () => {
    const { result } = renderHook(() => useAdminAction());
    const ok = deferred();
    const bad = deferred();

    let okOutcome!: Promise<boolean>;
    let badOutcome!: Promise<boolean>;
    act(() => {
      okOutcome = result.current.run('a', () => ok.promise, messages);
      badOutcome = result.current.run('b', () => bad.promise, messages);
    });

    await act(async () => {
      bad.reject(new Error('secret internal detail'));
      await badOutcome;
    });
    expect(await badOutcome).toBe(false);
    expect(result.current.isPendingKey('b')).toBe(false);
    expect(result.current.isPendingKey('a')).toBe(true);
    const toasts = useToastStore.getState().toasts;
    expect(toasts.map((t) => [t.message, t.type])).toEqual([['Could not save', 'error']]);

    await act(async () => {
      ok.resolve();
      await okOutcome;
    });
    expect(result.current.isPending).toBe(false);
  });
});
