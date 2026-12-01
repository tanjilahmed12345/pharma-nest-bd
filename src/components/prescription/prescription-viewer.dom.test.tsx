import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { PrescriptionImageDialog } from './prescription-image-dialog';
import { Modal } from '@/components/ui/modal';
import { PrescriptionCard } from './prescription-card';
import { localPrescriptionRepository } from '@/repositories/local/prescription.repository';
import { prescriptionService } from '@/services/prescription';
import { PrescriptionStatus, type Prescription, type PrescriptionPage } from '@/types';

const pages: PrescriptionPage[] = [
  { fileName: 'front.jpg', mimeType: 'image/jpeg', size: 3, dataUrl: 'data:image/jpeg;base64,AAAA' },
  { fileName: 'back.jpg', mimeType: 'image/jpeg', size: 3, dataUrl: 'data:image/jpeg;base64,BBBB' },
  { fileName: 'lab.pdf', mimeType: 'application/pdf', size: 3, dataUrl: 'data:application/pdf;base64,CCCC' },
];

function Harness({ onClose = () => {} }: { onClose?: () => void }) {
  const [index, setIndex] = useState<number | null>(null);
  return (
    <div>
      <button onClick={() => setIndex(0)}>Open viewer</button>
      <PrescriptionImageDialog
        pages={pages}
        index={index}
        onIndexChange={setIndex}
        onClose={() => {
          onClose();
          setIndex(null);
        }}
      />
    </div>
  );
}

afterEach(() => {
  document.body.style.overflow = '';
});

describe('PrescriptionImageDialog', () => {
  it('opens as a labelled modal dialog with the full-size image and moves focus to Close', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Open viewer' }));

    const dialog = screen.getByRole('dialog', { name: /Prescription page 1 of 3/ });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect((screen.getByRole('img') as HTMLImageElement).src).toBe('data:image/jpeg;base64,AAAA');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('closes on Escape and returns focus to the element that opened it', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const opener = screen.getByRole('button', { name: 'Open viewer' });
    await user.click(opener);

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(document.body.style.overflow).toBe('');
  });

  it('traps Tab and Shift+Tab inside the dialog', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open viewer' }));
    const dialog = screen.getByRole('dialog');
    const close = screen.getByRole('button', { name: 'Close' });
    const next = screen.getByRole('button', { name: 'Next page' });

    // Close -> Next (Previous is disabled on page 1) -> wraps back to Close.
    await user.tab();
    expect(document.activeElement).toBe(next);
    await user.tab();
    expect(document.activeElement).toBe(close);
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.tab({ shift: true });
    expect(document.activeElement).toBe(next);
  });

  it('navigates pages with the buttons and arrow keys, and offers a download for PDFs', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'Open viewer' }));

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByRole('dialog', { name: /page 2 of 3/ })).toBeTruthy();
    expect((screen.getByRole('img') as HTMLImageElement).src).toBe('data:image/jpeg;base64,BBBB');

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('dialog', { name: /page 3 of 3/ })).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
    const link = screen.getByRole('link', { name: 'Download PDF' }) as HTMLAnchorElement;
    expect(link.getAttribute('download')).toBe('lab.pdf');
    expect((screen.getByRole('button', { name: 'Next page' }) as HTMLButtonElement).disabled).toBe(true);

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('dialog', { name: /page 2 of 3/ })).toBeTruthy();
  });

  it('closes when the backdrop is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    await user.click(screen.getByRole('button', { name: 'Open viewer' }));
    const backdrop = screen.getByRole('dialog').parentElement!;
    await user.pointer({ keys: '[MouseLeft]', target: backdrop });
    expect(onClose).toHaveBeenCalled();
  });
});

const prescription: Prescription = {
  id: 'presc-1',
  userId: 'u1',
  imageUrl: pages[0].dataUrl,
  pages,
  fileName: 'front.jpg',
  patientName: 'Rahim',
  doctorName: '',
  issueDate: '2026-11-30',
  status: PrescriptionStatus.PENDING,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('PrescriptionImageDialog over a Modal (admin review)', () => {
  function ReviewHarness() {
    const [review, setReview] = useState(false);
    const [index, setIndex] = useState<number | null>(null);
    return (
      <div>
        <button onClick={() => setReview(true)}>Open review</button>
        <Modal isOpen={review} onClose={() => setReview(false)} title="Review Prescription">
          <button onClick={() => setIndex(0)}>Open page</button>
          <PrescriptionImageDialog pages={pages} index={index} onIndexChange={setIndex} onClose={() => setIndex(null)} />
        </Modal>
      </div>
    );
  }

  it('Escape closes only the viewer first, then the review modal; focus returns step by step', async () => {
    const user = userEvent.setup();
    render(<ReviewHarness />);
    const openReview = screen.getByRole('button', { name: 'Open review' });
    await user.click(openReview);
    const openPage = screen.getByRole('button', { name: 'Open page' });
    await user.click(openPage);
    expect(screen.getByRole('dialog', { name: /Prescription page 1 of 3/ })).toBeTruthy();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: /Prescription page/ })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Review Prescription' })).toBeTruthy();
    expect(document.activeElement).toBe(openPage);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(openReview);
    expect(document.body.style.overflow).toBe('');
  });

  it('Tab inside the viewer stays in the viewer, not pulled into the review modal', async () => {
    const user = userEvent.setup();
    render(<ReviewHarness />);
    await user.click(screen.getByRole('button', { name: 'Open review' }));
    await user.click(screen.getByRole('button', { name: 'Open page' }));

    const dialog = screen.getByRole('dialog', { name: /Prescription page/ });
    for (let i = 0; i < 6; i++) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
  });
});

describe('PrescriptionCard thumbnails', () => {
  it('shows a status pill and one button per page that opens the viewer at that page', async () => {
    const user = userEvent.setup();
    const onViewPage = vi.fn();
    render(<PrescriptionCard prescription={prescription} onViewPage={onViewPage} />);

    expect(screen.getByText('Pending Review')).toBeTruthy();
    expect(screen.getByText('Doctor not provided')).toBeTruthy();
    const buttons = screen.getAllByRole('button', { name: /View page \d of 3 full size/ });
    expect(buttons).toHaveLength(3);

    await user.click(buttons[1]);
    expect(onViewPage).toHaveBeenCalledWith(1);
  });

  it('renders no thumbnails for old records whose imageUrl is a dead mock path', () => {
    render(
      <PrescriptionCard
        prescription={{ ...prescription, pages: undefined, imageUrl: '/prescriptions/mock-1.jpg' }}
        onViewPage={() => {}}
      />
    );
    expect(screen.queryByRole('button', { name: /full size/ })).toBeNull();
  });
});

describe('local prescription repository storage guard', () => {
  const input = {
    userId: 'u1',
    imageUrl: pages[0].dataUrl,
    pages,
    fileName: 'front.jpg',
    patientName: 'Rahim',
    doctorName: '',
    issueDate: '2026-11-30',
    status: PrescriptionStatus.PENDING,
  };

  // Node's own (experimental) global localStorage can shadow happy-dom's, so use an explicit in-memory Storage.
  let store: Map<string, string>;
  let setItem: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    store = new Map();
    setItem = vi.fn((k: string, v: string) => void store.set(k, v));
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem,
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('stores pages and returns them', async () => {
    const created = await prescriptionService.uploadPrescription(input);
    const loaded = await prescriptionService.getPrescriptionById(created.id);
    expect(loaded.pages).toHaveLength(3);
    expect(loaded.status).toBe(PrescriptionStatus.PENDING);
  });

  it('throws a STORAGE_FULL error instead of silently losing the prescription when the quota is exceeded', async () => {
    setItem.mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(localPrescriptionRepository.create(input)).rejects.toMatchObject({ code: 'STORAGE_FULL' });
  });
});
