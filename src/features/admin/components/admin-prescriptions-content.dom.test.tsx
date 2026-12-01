import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PrescriptionStatus, type Prescription } from '@/types';
import { useToastStore } from '@/store/toast.store';

const getAllPrescriptions = vi.fn();
const approvePrescription = vi.fn();
const rejectPrescription = vi.fn();
const requestClarification = vi.fn();

vi.mock('@/services/admin', () => ({
  adminPrescriptionService: {
    getAllPrescriptions: (...a: unknown[]) => getAllPrescriptions(...a),
    approvePrescription: (...a: unknown[]) => approvePrescription(...a),
    rejectPrescription: (...a: unknown[]) => rejectPrescription(...a),
    requestClarification: (...a: unknown[]) => requestClarification(...a),
  },
}));

const { AdminPrescriptionsContent } = await import('./admin-prescriptions-content');

function prescription(id: string, patientName: string, over: Partial<Prescription> = {}): Prescription {
  return {
    id,
    userId: 'u1',
    imageUrl: '',
    pages: [
      { fileName: 'front.jpg', mimeType: 'image/jpeg', size: 3, dataUrl: 'data:image/jpeg;base64,AAAA' },
      { fileName: 'back.jpg', mimeType: 'image/jpeg', size: 3, dataUrl: 'data:image/jpeg;base64,BBBB' },
    ],
    fileName: 'front.jpg',
    patientName,
    doctorName: 'Dr. Rahman',
    issueDate: '2026-01-01',
    status: PrescriptionStatus.PENDING,
    createdAt: '2026-01-02T00:00:00.000Z',
    updatedAt: '',
    ...over,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  useToastStore.setState({ toasts: [] });
  document.body.style.overflow = '';
});

async function openReview(user: ReturnType<typeof userEvent.setup>, patient: string) {
  const buttons = await screen.findAllByRole('button', { name: `Review prescription for ${patient}` });
  await user.click(buttons[0]);
  return screen.getByRole('dialog', { name: 'Review Prescription' });
}

describe('AdminPrescriptionsContent', () => {
  it('shows a loading status, then the rows and tab counts', async () => {
    getAllPrescriptions.mockResolvedValue([
      prescription('a', 'Amina'),
      prescription('b', 'Bilal', { status: PrescriptionStatus.APPROVED }),
    ]);
    render(<AdminPrescriptionsContent />);
    expect(screen.getByRole('status').textContent).toContain('Loading prescriptions');

    await screen.findAllByText('Amina');
    expect(screen.getAllByText('Bilal').length).toBeGreaterThan(0);
    expect(screen.getByRole('tab', { name: /Pending/ }).textContent).toContain('1');
  });

  it('shows an error state with a retry when the load fails', async () => {
    getAllPrescriptions.mockRejectedValueOnce(new Error('boom')).mockResolvedValue([prescription('a', 'Amina')]);
    const user = userEvent.setup();
    render(<AdminPrescriptionsContent />);

    await screen.findByText('Could not load prescriptions');
    await user.click(screen.getByRole('button', { name: /try again|retry/i }));
    await screen.findAllByText('Amina');
  });

  it('shows an empty state when there are no prescriptions', async () => {
    getAllPrescriptions.mockResolvedValue([]);
    render(<AdminPrescriptionsContent />);
    await screen.findByText('No prescriptions yet');
  });

  it('asks for confirmation before rejecting, and only rejects when confirmed', async () => {
    getAllPrescriptions.mockResolvedValue([prescription('a', 'Amina')]);
    rejectPrescription.mockResolvedValue({});
    const user = userEvent.setup();
    render(<AdminPrescriptionsContent />);
    const review = await openReview(user, 'Amina');

    await user.type(within(review).getByRole('textbox', { name: 'Pharmacist Note' }), 'Blurry');
    await user.click(within(review).getByRole('button', { name: 'Reject' }));

    const confirm = screen.getByRole('alertdialog', { name: 'Reject this prescription?' });
    expect(rejectPrescription).not.toHaveBeenCalled();

    // Cancel keeps the review open and rejects nothing.
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Review Prescription' })).toBeTruthy();
    expect(rejectPrescription).not.toHaveBeenCalled();

    await user.click(within(review).getByRole('button', { name: 'Reject' }));
    await user.click(screen.getByRole('button', { name: 'Reject prescription' }));

    await waitFor(() => expect(rejectPrescription).toHaveBeenCalledWith('a', 'Blurry'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(getAllPrescriptions).toHaveBeenCalledTimes(2); // quiet refresh after the change
    expect(useToastStore.getState().toasts.map((t) => t.message)).toContain('Prescription rejected');
  });

  it('keeps the review open and toasts a generic error when rejecting fails', async () => {
    getAllPrescriptions.mockResolvedValue([prescription('a', 'Amina')]);
    rejectPrescription.mockRejectedValue(new Error('secret db detail'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    render(<AdminPrescriptionsContent />);
    const review = await openReview(user, 'Amina');

    await user.click(within(review).getByRole('button', { name: 'Reject' }));
    await user.click(screen.getByRole('button', { name: 'Reject prescription' }));

    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(screen.getByRole('dialog', { name: 'Review Prescription' })).toBeTruthy();
    const messages = useToastStore.getState().toasts.map((t) => t.message);
    expect(messages).toContain('Could not reject the prescription. Please try again.');
    expect(messages.join(' ')).not.toContain('secret');
  });

  it('approves directly without a confirmation', async () => {
    getAllPrescriptions.mockResolvedValue([prescription('a', 'Amina')]);
    approvePrescription.mockResolvedValue({});
    const user = userEvent.setup();
    render(<AdminPrescriptionsContent />);
    const review = await openReview(user, 'Amina');

    await user.click(within(review).getByRole('button', { name: 'Approve' }));

    await waitFor(() => expect(approvePrescription).toHaveBeenCalledWith('a', undefined));
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('opens the thumbnail viewer at the clicked page; Escape closes the viewer first, then the review', async () => {
    getAllPrescriptions.mockResolvedValue([prescription('a', 'Amina')]);
    const user = userEvent.setup();
    render(<AdminPrescriptionsContent />);
    const review = await openReview(user, 'Amina');

    await user.click(within(review).getByRole('button', { name: 'View page 2 of 2 full size' }));
    expect(screen.getByRole('dialog', { name: /Prescription page 2 of 2/ })).toBeTruthy();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: /Prescription page/ })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Review Prescription' })).toBeTruthy();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });
});
