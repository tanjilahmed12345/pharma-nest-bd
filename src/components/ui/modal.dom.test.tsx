import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal } from './modal';
import { Drawer } from './drawer';
import { ConfirmDialog } from './confirm-dialog';

function ModalHarness({ withField = true }: { withField?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button onClick={() => setOpen(true)}>Open modal</button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Edit thing">
        {withField && <input aria-label="Name" />}
        <button>Save</button>
      </Modal>
    </div>
  );
}

describe('Modal', () => {
  it('renders nothing while closed and a labelled modal dialog when open', async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Open modal' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit thing' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
  });

  it('moves focus to the first text field in the body when it opens', async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    await user.click(screen.getByRole('button', { name: 'Open modal' }));
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
  });

  it('falls back to the Close button when the body has no text field', async () => {
    const user = userEvent.setup();
    render(<ModalHarness withField={false} />);
    await user.click(screen.getByRole('button', { name: 'Open modal' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
  });

  it('traps Tab and Shift+Tab inside the dialog', async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    await user.click(screen.getByRole('button', { name: 'Open modal' }));
    const close = screen.getByRole('button', { name: 'Close' });
    const save = screen.getByRole('button', { name: 'Save' });

    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
    await user.tab();
    expect(document.activeElement).toBe(save);
    await user.tab(); // past the last element wraps to the first
    expect(document.activeElement).toBe(close);
    await user.tab({ shift: true }); // before the first wraps to the last
    expect(document.activeElement).toBe(save);
  });

  it('closes on Escape and returns focus to the element that opened it', async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    const opener = screen.getByRole('button', { name: 'Open modal' });
    await user.click(opener);
    expect(screen.getByRole('dialog')).toBeTruthy();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('closes from the Close button and the backdrop, returning focus each time', async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    const opener = screen.getByRole('button', { name: 'Open modal' });

    await user.click(opener);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);

    await user.click(opener);
    const backdrop = screen.getByRole('dialog').parentElement!;
    await user.click(backdrop);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('does not close when the click starts inside the dialog', async () => {
    const user = userEvent.setup();
    render(<ModalHarness />);
    await user.click(screen.getByRole('button', { name: 'Open modal' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('locks body scroll while open and restores it on close', async () => {
    const user = userEvent.setup();
    document.body.style.overflow = '';
    render(<ModalHarness />);
    await user.click(screen.getByRole('button', { name: 'Open modal' }));
    expect(document.body.style.overflow).toBe('hidden');
    await user.keyboard('{Escape}');
    expect(document.body.style.overflow).toBe('');
  });
});

function LayeredHarness({ onDrawerClose, onModalClose }: { onDrawerClose: () => void; onModalClose: () => void }) {
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <div>
      <button onClick={() => setDrawer(true)}>Open drawer</button>
      <Drawer
        isOpen={drawer}
        onClose={() => {
          onDrawerClose();
          setDrawer(false);
        }}
        title="Cart"
      >
        <button onClick={() => setModal(true)}>Open modal from drawer</button>
        <Modal
          isOpen={modal}
          onClose={() => {
            onModalClose();
            setModal(false);
          }}
          title="Details"
        >
          <button onClick={() => setConfirm(true)}>Ask to confirm</button>
          <ConfirmDialog
            isOpen={confirm}
            title="Sure?"
            description="Really."
            onConfirm={() => setConfirm(false)}
            onCancel={() => setConfirm(false)}
          />
        </Modal>
      </Drawer>
    </div>
  );
}

describe('layered Modal, Drawer and ConfirmDialog', () => {
  it('Escape closes only the topmost layer, one layer per press', async () => {
    const user = userEvent.setup();
    const onDrawerClose = vi.fn();
    const onModalClose = vi.fn();
    render(<LayeredHarness onDrawerClose={onDrawerClose} onModalClose={onModalClose} />);

    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    await user.click(screen.getByRole('button', { name: 'Open modal from drawer' }));
    await user.click(screen.getByRole('button', { name: 'Ask to confirm' }));
    expect(screen.getByRole('alertdialog')).toBeTruthy();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Details' })).toBeTruthy();
    expect(onModalClose).not.toHaveBeenCalled();
    expect(onDrawerClose).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Details' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Cart' })).toBeTruthy();
    expect(onModalClose).toHaveBeenCalledTimes(1);
    expect(onDrawerClose).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onDrawerClose).toHaveBeenCalledTimes(1);
  });

  it('Tab inside a nested dialog is not pulled back by the dialog it is nested in', async () => {
    const user = userEvent.setup();
    render(<LayeredHarness onDrawerClose={vi.fn()} onModalClose={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    await user.click(screen.getByRole('button', { name: 'Open modal from drawer' }));
    await user.click(screen.getByRole('button', { name: 'Ask to confirm' }));

    const cancel = screen.getByRole('button', { name: 'Cancel' });
    const confirm = screen.getByRole('button', { name: 'Confirm' });
    expect(document.activeElement).toBe(cancel);
    await user.tab();
    expect(document.activeElement).toBe(confirm);
    await user.tab();
    expect(document.activeElement).toBe(cancel);
  });

  it('keeps the scroll lock until the last layer closes, whatever order they close in', async () => {
    const user = userEvent.setup();
    document.body.style.overflow = '';
    render(<LayeredHarness onDrawerClose={vi.fn()} onModalClose={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    await user.click(screen.getByRole('button', { name: 'Open modal from drawer' }));
    expect(document.body.style.overflow).toBe('hidden');

    await user.keyboard('{Escape}'); // modal closes, drawer still open
    expect(document.body.style.overflow).toBe('hidden');
    await user.keyboard('{Escape}');
    expect(document.body.style.overflow).toBe('');
  });
});

describe('Drawer', () => {
  function DrawerHarness() {
    const [open, setOpen] = useState(false);
    return (
      <div>
        <button onClick={() => setOpen(true)}>Open drawer</button>
        <Drawer isOpen={open} onClose={() => setOpen(false)} title="Cart" side="left">
          <a href="/shop">Shop</a>
        </Drawer>
      </div>
    );
  }

  it('is a labelled dialog, focuses Close, traps Tab, and Escape returns focus to the opener', async () => {
    const user = userEvent.setup();
    render(<DrawerHarness />);
    const opener = screen.getByRole('button', { name: 'Open drawer' });
    await user.click(opener);

    expect(screen.getByRole('dialog', { name: 'Cart' }).getAttribute('aria-modal')).toBe('true');
    const close = screen.getByRole('button', { name: 'Close' });
    const link = screen.getByRole('link', { name: 'Shop' });
    expect(document.activeElement).toBe(close);
    await user.tab();
    expect(document.activeElement).toBe(link);
    await user.tab();
    expect(document.activeElement).toBe(close);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(link);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
