import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useToastStore } from '@/store/toast.store';
import { useAdminData } from './use-admin-data';

describe('useAdminData', () => {
  beforeEach(() => {
    useToastStore.setState({ toasts: [] });
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads, then reports ready with the data', async () => {
    const loader = vi.fn().mockResolvedValue(['a']);
    const { result } = renderHook(() => useAdminData(loader));

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.data).toEqual(['a']);
  });

  it('reports error when the initial load fails, and retry recovers through loading', async () => {
    const loader = vi.fn().mockRejectedValueOnce(new Error('boom')).mockResolvedValue(['a']);
    const { result } = renderHook(() => useAdminData(loader));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.data).toBeUndefined();
    expect(useToastStore.getState().toasts).toHaveLength(0);

    act(() => result.current.retry());
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.data).toEqual(['a']);
  });

  it('keeps ready with the existing data and shows an error toast when a quiet refresh fails', async () => {
    const loader = vi.fn().mockResolvedValueOnce(['a']).mockRejectedValueOnce(new Error('boom'));
    const { result } = renderHook(() => useAdminData(loader));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    act(() => result.current.refresh());
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(useToastStore.getState().toasts).toHaveLength(1));

    expect(result.current.status).toBe('ready');
    expect(result.current.data).toEqual(['a']);
    expect(result.current.error).toBeNull();
    const toast = useToastStore.getState().toasts[0];
    expect(toast.type).toBe('error');
    // The raw error text must not reach the UI.
    expect(toast.message).not.toContain('boom');
  });

  it('applies new data after a successful quiet refresh without showing loading', async () => {
    const loader = vi.fn().mockResolvedValueOnce(['a']).mockResolvedValueOnce(['a', 'b']);
    const { result } = renderHook(() => useAdminData(loader));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    act(() => result.current.refresh());
    expect(result.current.status).toBe('ready');
    await waitFor(() => expect(result.current.data).toEqual(['a', 'b']));
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it('a failed retry after an error stays in error with no toast', async () => {
    const loader = vi.fn().mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useAdminData(loader));
    await waitFor(() => expect(result.current.status).toBe('error'));

    act(() => result.current.retry());
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it('a quiet refresh before any data has loaded still fails into the error state', async () => {
    const loader = vi.fn().mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useAdminData(loader));
    await waitFor(() => expect(result.current.status).toBe('error'));

    act(() => result.current.refresh());
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(2));
    expect(result.current.status).toBe('error');
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });
});
