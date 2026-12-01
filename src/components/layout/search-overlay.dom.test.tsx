import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { initializeMockDatabase } from '@/lib/mock/seed-initializer';
import { useUIStore } from '@/store/ui.store';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { SearchOverlay } from './search-overlay';
import { rememberSearchOpener } from './search-opener';

beforeEach(() => {
  localStorage.clear();
  initializeMockDatabase();
  useUIStore.setState({ isSearchOpen: false });
});

describe('SearchOverlay (mobile sheet)', () => {
  it('renders nothing while closed', () => {
    render(<SearchOverlay />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens as a modal dialog with the combobox focused and suggestions inline', async () => {
    useUIStore.setState({ isSearchOpen: true });
    render(<SearchOverlay />);
    const dialog = screen.getByRole('dialog', { name: 'Search' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const input = screen.getByRole('combobox');
    await waitFor(() => expect(document.activeElement).toBe(input));
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('closes on Escape and from the Cancel button', async () => {
    const user = userEvent.setup();
    useUIStore.setState({ isSearchOpen: true });
    render(<SearchOverlay />);
    await user.keyboard('{Escape}');
    expect(useUIStore.getState().isSearchOpen).toBe(false);

    useUIStore.setState({ isSearchOpen: true });
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(useUIStore.getState().isSearchOpen).toBe(false);
  });

  it('returns focus to the control that opened it', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">opener</button>
        <SearchOverlay />
      </>,
    );
    const opener = screen.getByRole('button', { name: 'opener' });
    opener.focus();
    act(() => useUIStore.getState().setSearch(true));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('combobox')));

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('uses the registered opener when the browser did not focus the button on click', async () => {
    render(
      <>
        <button type="button">opener</button>
        <SearchOverlay />
      </>,
    );
    const opener = screen.getByRole('button', { name: 'opener' });
    rememberSearchOpener(opener);
    act(() => useUIStore.getState().setSearch(true));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('combobox')));
    act(() => useUIStore.getState().setSearch(false));
    expect(document.activeElement).toBe(opener);
  });
});
