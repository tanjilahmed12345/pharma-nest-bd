import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { initializeMockDatabase } from '@/lib/mock/seed-initializer';
import { RECENT_SEARCHES_KEY } from './search-suggestions';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

import { SearchCombobox } from './search-combobox';

function setup(props: React.ComponentProps<typeof SearchCombobox> = {}) {
  const user = userEvent.setup();
  render(<SearchCombobox {...props} />);
  const input = screen.getByRole('combobox');
  return { user, input };
}

async function typeAndWait(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(screen.getByRole('combobox'), text);
  // The "Search for ..." row is always last; real suggestions arrive after the debounce.
  await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/suggestions available|No medicines found/));
}

beforeEach(() => {
  localStorage.clear();
  initializeMockDatabase();
  push.mockClear();
});

describe('SearchCombobox aria', () => {
  it('exposes the combobox pattern and starts collapsed', () => {
    const { input } = setup();
    expect(input.getAttribute('role')).toBe('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');
    expect(input.getAttribute('aria-activedescendant')).toBeNull();
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('opens a listbox of options on focus and links it with aria-controls', async () => {
    const { user, input } = setup();
    await user.click(input);
    const listbox = screen.getByRole('listbox');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(input.getAttribute('aria-controls')).toBe(listbox.id);
    expect(within(listbox).getAllByRole('option').length).toBeGreaterThan(0);
  });

  it('shows popular searches when the field is empty and there is no history', async () => {
    const { user, input } = setup();
    await user.click(input);
    const group = screen.getByRole('group', { name: 'Popular searches' });
    expect(within(group).getByRole('option', { name: 'Napa' })).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Recent searches' })).toBeNull();
  });

  it('keeps aria-activedescendant in step with the highlighted option', async () => {
    const { user, input } = setup();
    await typeAndWait(user, 'napa');
    const options = screen.getAllByRole('option');
    expect(input.getAttribute('aria-activedescendant')).toBeNull();
    expect(options.every((o) => o.getAttribute('aria-selected') === 'false')).toBe(true);

    await user.keyboard('{ArrowDown}');
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0].id);
    expect(options[0].getAttribute('aria-selected')).toBe('true');
    expect(options[1].getAttribute('aria-selected')).toBe('false');
    // Focus never leaves the input: the option is "active", not focused.
    expect(document.activeElement).toBe(input);
  });

  it('announces the result count in a polite live region', async () => {
    const { user } = setup();
    await typeAndWait(user, 'napa');
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toMatch(/^\d+ suggestions available$/);
  });
});

describe('SearchCombobox suggestions', () => {
  it('shows image, name, generic, price, badge and highlights the matched text', async () => {
    const { user } = setup();
    await typeAndWait(user, 'seclo');
    const option = screen.getAllByRole('option').find((o) => o.textContent?.includes('Seclo 20mg'))!;
    expect(option).toBeTruthy();
    expect(option.querySelector('svg[role="img"], svg')).toBeTruthy();
    expect(within(option).getByText('Brand')).toBeTruthy();
    expect(within(option).getByText('Rx')).toBeTruthy();
    expect(option.textContent).toMatch(/৳\d/);
    expect(option.textContent).toContain('Omeprazole');
    const marks = Array.from(option.querySelectorAll('mark')).map((m) => m.textContent?.toLowerCase());
    expect(marks).toContain('seclo');
  });

  it('labels results found through the generic name as Generic', async () => {
    const { user } = setup();
    await typeAndWait(user, 'paracetamol');
    const napa = screen.getAllByRole('option').find((o) => o.textContent?.includes('Napa 500mg'))!;
    expect(within(napa).getByText('Generic')).toBeTruthy();
  });

  it('matches a category by name', async () => {
    const { user } = setup();
    await typeAndWait(user, 'baby care');
    const category = screen.getAllByRole('option').find((o) => o.textContent?.includes('Browse category'))!;
    expect(category.textContent).toContain('Baby Care');
    await user.click(category);
    expect(push).toHaveBeenCalledWith('/shop?category=cat-4');
  });

  it('says so when nothing matches and still offers a full search', async () => {
    const { user } = setup();
    await typeAndWait(user, 'zzzzqq');
    // Once visible, once in the screen-reader live region.
    expect(screen.getAllByText('No medicines found for "zzzzqq"')).toHaveLength(2);
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option').textContent).toContain('Search for "zzzzqq"');
  });
});

describe('SearchCombobox keyboard', () => {
  it('moves with ArrowDown and ArrowUp and wraps around', async () => {
    const { user, input } = setup();
    await typeAndWait(user, 'napa');
    const options = screen.getAllByRole('option');
    const active = () => options.findIndex((o) => o.id === input.getAttribute('aria-activedescendant'));

    await user.keyboard('{ArrowDown}');
    expect(active()).toBe(0);
    await user.keyboard('{ArrowDown}');
    expect(active()).toBe(1);
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(active()).toBe(options.length - 1);
    await user.keyboard('{ArrowDown}');
    expect(active()).toBe(0);
  });

  it('opens the list on ArrowDown when it was closed with Esc', async () => {
    const { user, input } = setup();
    await user.click(input);
    await user.keyboard('{Escape}');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    await user.keyboard('{ArrowDown}');
    expect(input.getAttribute('aria-expanded')).toBe('true');
  });

  it('Enter on the highlighted product opens its page', async () => {
    const { user } = setup();
    await typeAndWait(user, 'seclo');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0][0]).toMatch(/^\/product\/.+/);
  });

  it('Enter on free text goes to /search?q=', async () => {
    const { user } = setup();
    await user.type(screen.getByRole('combobox'), 'vitamin c{Enter}');
    expect(push).toHaveBeenCalledWith('/search?q=vitamin%20c');
  });

  it('Enter with nothing typed does not navigate', async () => {
    const { user, input } = setup();
    await user.click(input);
    await user.keyboard('{Enter}');
    expect(push).not.toHaveBeenCalled();
  });

  it('Escape closes the list and keeps the text; a second Escape clears it', async () => {
    const { user, input } = setup();
    await typeAndWait(user, 'napa');
    expect(input.getAttribute('aria-expanded')).toBe('true');

    await user.keyboard('{ArrowDown}{Escape}');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.getAttribute('aria-activedescendant')).toBeNull();
    expect(screen.queryByRole('listbox')).toBeNull();
    expect((input as HTMLInputElement).value).toBe('napa');

    await user.keyboard('{Escape}');
    expect((input as HTMLInputElement).value).toBe('');
  });

  it('in the mobile sheet, Escape asks the host to close', async () => {
    const onEscape = vi.fn();
    const { user, input } = setup({ variant: 'sheet', onEscape });
    await user.click(input);
    await user.keyboard('{Escape}');
    expect(onEscape).toHaveBeenCalledTimes(1);
  });

  it('closes when focus leaves the control', async () => {
    const { user, input } = setup();
    await user.click(input);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    await user.tab({ shift: true });
    await waitFor(() => expect(input.getAttribute('aria-expanded')).toBe('false'));
  });
});

describe('SearchCombobox recent searches', () => {
  it('saves a submitted search, newest first, without duplicates', async () => {
    const { user } = setup();
    const input = screen.getByRole('combobox');
    await user.type(input, 'napa{Enter}');
    await user.clear(input);
    await user.type(input, 'seclo{Enter}');
    await user.clear(input);
    await user.type(input, 'NAPA{Enter}');
    expect(JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY)!)).toEqual(['NAPA', 'seclo']);
  });

  it('lists recent searches above the popular ones and re-runs one on click', async () => {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(['ceevit', 'napa']));
    const { user, input } = setup();
    await user.click(input);
    const recent = screen.getByRole('group', { name: 'Recent searches' });
    const labels = within(recent).getAllByRole('option').map((o) => o.textContent);
    expect(labels).toEqual(['ceevit', 'napa']);
    await user.click(within(recent).getByRole('option', { name: 'napa' }));
    expect(push).toHaveBeenCalledWith('/search?q=napa');
  });

  it('clears the history from the button', async () => {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(['ceevit']));
    const { user, input } = setup();
    await user.click(input);
    await user.click(screen.getByRole('button', { name: 'Clear recent searches' }));
    expect(localStorage.getItem(RECENT_SEARCHES_KEY)).toBeNull();
    expect(screen.queryByRole('group', { name: 'Recent searches' })).toBeNull();
    expect(screen.getByRole('group', { name: 'Popular searches' })).toBeTruthy();
  });

  it('survives corrupt or blocked storage', async () => {
    localStorage.setItem(RECENT_SEARCHES_KEY, '{not json');
    const { user, input } = setup();
    await user.click(input);
    expect(screen.queryByRole('group', { name: 'Recent searches' })).toBeNull();

    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    await user.type(input, 'napa{Enter}');
    expect(push).toHaveBeenCalledWith('/search?q=napa');
    setItem.mockRestore();
  });
});

describe('SearchCombobox IME and stale results', () => {
  it('does not submit or navigate on Enter while an IME composition is open', async () => {
    const { user, input } = setup();
    await user.type(input, 'napa');
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
    expect(push).not.toHaveBeenCalled();
    // A normal Enter afterwards still works.
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(push).toHaveBeenCalledWith('/search?q=napa');
  });

  it('never activates an option from an earlier query while new suggestions are loading', async () => {
    const { user, input } = setup();
    await typeAndWait(user, 'nap');
    expect(screen.getAllByRole('option').length).toBeGreaterThan(1);

    // Type one more character and press ArrowDown + Enter before the debounce fires.
    await user.type(input, 'a');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    await user.keyboard('{ArrowDown}{Enter}');
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith('/search?q=napa');
  });

  it('gives the input a keyboard hint and lets a caller name the search landmark', async () => {
    const { input } = setup({ label: 'Search medicines' });
    const hint = document.getElementById(input.getAttribute('aria-describedby')!)!;
    expect(hint.textContent).toMatch(/Esc/);
    expect(screen.getByRole('search', { name: 'Search medicines' })).toBeTruthy();
  });
});
