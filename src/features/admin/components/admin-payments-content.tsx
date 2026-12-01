'use client';

import { useMemo, useState } from 'react';
import { PaymentSubmission, PaymentStatus } from '@/types';
import { adminPaymentService } from '@/services/admin';
import { formatDate } from '@/lib/utils';
import { PAYMENT_STATUS_LABELS } from '@/lib/constants';
import { AdminPageHeader } from './admin-page-header';
import { AdminDataTable, type AdminColumn } from '@/components/admin/admin-data-table';
import { AdminLinkButton } from '@/components/admin/admin-link-button';
import { AdminListSkeleton, AdminLoadError } from '@/components/admin/admin-states';
import { Tabs, Tab } from '@/components/ui/tabs';
import { StatusPill } from '@/components/common/status-pill';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Modal } from '@/components/ui/modal';
import { Money } from '@/components/ui/price';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState } from '@/components/ui/empty-state';
import { useAdminData } from '../hooks/use-admin-data';
import { useAdminAction } from '../hooks/use-admin-action';
import { Wallet, Check, X, SearchX } from 'lucide-react';

const TAB_DEFS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'submitted', label: 'Submitted' },
  { id: 'verified', label: 'Verified' },
  { id: 'rejected', label: 'Rejected' },
];

const methodLabels: Record<string, string> = { bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket', cod: 'COD' };

const loadPayments = () => adminPaymentService.getAllPayments();

const isReviewable = (p: PaymentSubmission) => p.status === PaymentStatus.PENDING || p.status === PaymentStatus.SUBMITTED;

export function AdminPaymentsContent() {
  const { data, status, refresh, retry } = useAdminData(loadPayments);
  const { run, isPendingKey } = useAdminAction();
  const [activeTab, setActiveTab] = useState('all');
  const [reviewTarget, setReviewTarget] = useState<PaymentSubmission | null>(null);
  const [note, setNote] = useState('');
  const [confirmReject, setConfirmReject] = useState(false);

  const payments = useMemo(() => data ?? [], [data]);

  const tabs: Tab[] = useMemo(
    () =>
      TAB_DEFS.map((t) => ({
        ...t,
        count: t.id === 'all' ? payments.length : payments.filter((p) => p.status === t.id).length,
      })),
    [payments],
  );

  const filtered = activeTab === 'all' ? payments : payments.filter((p) => p.status === activeTab);

  const closeReview = () => {
    setReviewTarget(null);
    setConfirmReject(false);
    setNote('');
  };

  const handleVerify = async () => {
    if (!reviewTarget) return;
    const target = reviewTarget;
    const ok = await run('verify', () => adminPaymentService.verifyPayment(target.id, note || undefined), {
      success: 'Payment verified',
      failure: 'Could not verify the payment. Please try again.',
    });
    if (ok) {
      closeReview();
      refresh();
    }
  };

  const handleReject = async () => {
    if (!reviewTarget) return;
    const target = reviewTarget;
    const ok = await run('reject', () => adminPaymentService.rejectPayment(target.id, note || 'Payment rejected'), {
      success: 'Payment rejected',
      failure: 'Could not reject the payment. Please try again.',
    });
    if (ok) {
      closeReview();
      refresh();
    }
  };

  if (status === 'loading') return <AdminListSkeleton rows={5} toolbar={false} label="Loading payments" />;
  if (status === 'error') return <AdminLoadError what="payments" onRetry={retry} />;

  const columns: AdminColumn<PaymentSubmission>[] = [
    {
      id: 'method',
      header: 'Method',
      card: 'title',
      cell: (p) => (
        <div className="flex items-center justify-between gap-2 md:block">
          <Badge variant="primary">{methodLabels[p.method] || p.method}</Badge>
          <p className="text-xs text-muted-foreground md:mt-0.5">{formatDate(p.createdAt)}</p>
        </div>
      ),
    },
    { id: 'sender', header: 'Sender', cell: (p) => <span className="font-mono text-sm">{p.senderNumber || '-'}</span> },
    { id: 'txn', header: 'TxnID', hideBelowLg: true, cell: (p) => <span className="font-mono text-sm break-all">{p.transactionId || '-'}</span> },
    { id: 'amount', header: 'Amount', cell: (p) => <Money locale="en" amount={p.amount} className="text-sm font-medium" /> },
    { id: 'status', header: 'Status', cell: (p) => <StatusPill status={p.status} label={PAYMENT_STATUS_LABELS[p.status] || p.status} /> },
    {
      id: 'action',
      header: 'Action',
      card: 'actions',
      cell: (p) =>
        isReviewable(p) ? (
          <Button
            variant="outline"
            size="sm"
            aria-label={`Review ${methodLabels[p.method] || p.method} payment of ${p.amount}`}
            onClick={() => {
              setReviewTarget(p);
              setNote('');
            }}
          >
            Review
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">Reviewed</span>
        ),
    },
  ];

  return (
    <div>
      <AdminPageHeader title="Payments" description="Verify wallet payment submissions" />

      {payments.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-10 w-10" />}
          title="No payment submissions yet"
          description="Wallet payments (bKash, Nagad, Rocket) show up here for you to verify."
          action={<AdminLinkButton href="/admin/orders" variant="outline">View orders</AdminLinkButton>}
        />
      ) : (
        <>
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} className="mb-4" />
          {filtered.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-10 w-10" />}
              title="No payments found"
              description="Nothing in this tab right now."
              action={
                <Button variant="outline" onClick={() => setActiveTab('all')}>
                  Show all payments
                </Button>
              }
            />
          ) : (
            <AdminDataTable label="Payments" columns={columns} rows={filtered} rowKey={(p) => p.id} />
          )}
        </>
      )}

      <Modal isOpen={!!reviewTarget} onClose={closeReview} title="Review Payment">
        {reviewTarget && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Method</dt>
                <dd className="font-medium">{methodLabels[reviewTarget.method] || reviewTarget.method}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Amount</dt>
                <dd className="font-medium">
                  <Money locale="en" amount={reviewTarget.amount} />
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted-foreground">Sender</dt>
                <dd className="font-mono break-all">{reviewTarget.senderNumber || '-'}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-muted-foreground">Txn ID</dt>
                <dd className="font-mono break-all">{reviewTarget.transactionId || '-'}</dd>
              </div>
            </dl>
            <Textarea label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={handleVerify} isLoading={isPendingKey('verify')} disabled={isPendingKey('reject')} variant="success">
                <Check className="h-4 w-4" aria-hidden="true" /> Verify
              </Button>
              <Button variant="danger" onClick={() => setConfirmReject(true)} disabled={isPendingKey('verify')}>
                <X className="h-4 w-4" aria-hidden="true" /> Reject
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmReject && !!reviewTarget}
        title="Reject this payment?"
        description={
          reviewTarget ? (
            <>
              The {methodLabels[reviewTarget.method] || reviewTarget.method} payment of <Money locale="en" amount={reviewTarget.amount} /> will be marked rejected and the
              order&apos;s payment status will follow. The customer will need to resubmit.
            </>
          ) : null
        }
        confirmLabel="Reject payment"
        isLoading={isPendingKey('reject')}
        onConfirm={handleReject}
        onCancel={() => setConfirmReject(false)}
      />
    </div>
  );
}
