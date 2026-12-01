import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('./admin-sidebar', () => ({
  AdminSidebarContent: () => <nav aria-label="Admin sections">sidebar</nav>,
}));

import { AdminMobileNav } from './admin-mobile-nav';

type Listener = (e: { matches: boolean }) => void;

/** A controllable matchMedia: `setMatches` fires the registered change listeners. */
function installMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<Listener>();
  const addEventListener = vi.fn((_type: string, l: Listener) => listeners.add(l));
  const removeEventListener = vi.fn((_type: string, l: Listener) => listeners.delete(l));
  window.matchMedia = vi.fn().mockImplementation(() => ({
    get matches() {
      return matches;
    },
    addEventListener,
    removeEventListener,
  })) as unknown as typeof window.matchMedia;
  return {
    addEventListener,
    removeEventListener,
    listeners,
    setMatches(value: boolean) {
      matches = value;
      listeners.forEach((l) => l({ matches: value }));
    },
  };
}

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(true)}>Open menu</button>
      <AdminMobileNav isOpen={open} onClose={() => setOpen(false)} />
    </div>
  );
}

describe('AdminMobileNav', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    document.body.style.overflow = '';
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    document.body.style.overflow = '';
  });

  it('locks body scroll while open and releases it on close', async () => {
    installMatchMedia(false);
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(screen.getByRole('dialog', { name: 'Admin menu' })).toBeTruthy();
    expect(document.body.style.overflow).toBe('hidden');

    await user.click(screen.getByRole('button', { name: 'Close menu' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('closes and releases the scroll lock when the viewport reaches lg', async () => {
    const media = installMatchMedia(false);
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(document.body.style.overflow).toBe('hidden');
    expect(media.listeners.size).toBe(1);

    act(() => media.setMatches(true));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('ignores a change that stays below lg', async () => {
    const media = installMatchMedia(false);
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open menu' }));

    act(() => media.setMatches(false));

    expect(screen.getByRole('dialog', { name: 'Admin menu' })).toBeTruthy();
  });

  it('removes the media listener when it closes and when it unmounts', async () => {
    const media = installMatchMedia(false);
    const user = userEvent.setup();
    const { unmount } = render(<Harness />);

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(media.listeners.size).toBe(1);
    await user.click(screen.getByRole('button', { name: 'Close menu' }));
    expect(media.listeners.size).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    expect(media.listeners.size).toBe(1);
    unmount();
    expect(media.listeners.size).toBe(0);
    expect(media.removeEventListener).toHaveBeenCalledTimes(2);
  });
});
