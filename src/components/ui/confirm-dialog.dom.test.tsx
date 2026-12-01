import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './confirm-dialog';

function Harness({ onConfirm = vi.fn(), isLoading = false }: { onConfirm?: () => void; isLoading?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(true)}>Delete thing</button>
      <ConfirmDialog
        isOpen={open}
        title="Delete this thing?"
        description="It cannot be undone."
        confirmLabel="Delete it"
        isLoading={isLoading}
        onConfirm={onConfirm}
        onCancel={() => setOpen(false)}
      />
    </div>
  );
}

describe('ConfirmDialog', () => {
  it('renders nothing while closed', () => {
    render(<Harness />);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('is a labelled, described alertdialog and starts focus on Cancel', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Delete thing' }));

    const dialog = screen.getByRole('alertdialog', { name: 'Delete this thing?' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById(dialog.getAttribute('aria-describedby')!)?.textContent).toBe('It cannot be undone.');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
  });

  it('traps Tab and Shift+Tab inside the dialog', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Delete thing' }));
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const confirm = screen.getByRole('button', { name: 'Delete it' });

    expect(document.activeElement).toBe(cancel);
    await user.tab();
    expect(document.activeElement).toBe(confirm);
    await user.tab(); // wraps to the first control, never to the page behind
    expect(document.activeElement).toBe(cancel);
    await user.tab({ shift: true }); // wraps backwards to the last control
    expect(document.activeElement).toBe(confirm);
  });

  it('closes on Escape and returns focus to the opener', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Delete thing' });
    await user.click(opener);
    expect(screen.getByRole('alertdialog')).toBeTruthy();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('returns focus to the opener after Cancel', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Delete thing' });
    await user.click(opener);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(document.activeElement).toBe(opener);
  });

  it('calls onConfirm from the confirm button only', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    await user.click(screen.getByRole('button', { name: 'Delete thing' }));
    expect(onConfirm).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Delete it' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('ignores Escape and locks both buttons while the action is running', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Delete thing' }));
    // Same open state, now loading: Harness holds `open`, so drive isLoading through a standalone render.
    rerender(<Harness isLoading />);
    const dialog = screen.getByRole('alertdialog');
    expect(screen.getByRole('button', { name: 'Cancel' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: /Delete it/ }).hasAttribute('disabled')).toBe(true);

    await user.keyboard('{Escape}');
    expect(screen.getByRole('alertdialog')).toBe(dialog);
  });

  it('stops Escape from reaching a listener underneath (for example a Modal)', async () => {
    const user = userEvent.setup();
    const underneath = vi.fn();
    document.addEventListener('keydown', underneath);
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Delete thing' }));
    await user.keyboard('{Escape}');
    document.removeEventListener('keydown', underneath);
    expect(underneath).not.toHaveBeenCalledWith(expect.objectContaining({ key: 'Escape' }));
  });
});
