'use client';

import { useMemo, useState } from 'react';
import { Prescription } from '@/types';
import { adminPrescriptionService } from '@/services/admin';
import { formatDate } from '@/lib/utils';
import { AdminPageHeader } from './admin-page-header';
import { AdminDataTable, type AdminColumn } from '@/components/admin/admin-data-table';
import { AdminListSkeleton, AdminLoadError } from '@/components/admin/admin-states';
import { Tabs, Tab } from '@/components/ui/tabs';
import { PrescriptionStatusBadge } from '@/components/prescription/prescription-status-badge';
import { PrescriptionImageDialog } from '@/components/prescription/prescription-image-dialog';
import { getPrescriptionPages } from '@/components/prescription/prescription-pages';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Modal } from '@/components/ui/modal';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState } from '@/components/ui/empty-state';
import { useAdminData } from '../hooks/use-admin-data';
import { useAdminAction } from '../hooks/use-admin-action';
import { FileText, Check, X, HelpCircle, ZoomIn, SearchX } from 'lucide-react';

const TAB_DEFS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'needs_clarification', label: 'Needs Info' },
];

const loadPrescriptions = () => adminPrescriptionService.getAllPrescriptions();

export function AdminPrescriptionsContent() {
  const { data, status, refresh, retry } = useAdminData(loadPrescriptions);
  const { run, isPendingKey, isPending } = useAdminAction();
  const [activeTab, setActiveTab] = useState('all');
  const [reviewTarget, setReviewTarget] = useState<Prescription | null>(null);
  const [note, setNote] = useState('');
  const [confirmReject, setConfirmReject] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const prescriptions = useMemo(() => data ?? [], [data]);

  const tabs: Tab[] = useMemo(
    () =>
      TAB_DEFS.map((t) => ({
        ...t,
        count: t.id === 'all' ? prescriptions.length : prescriptions.filter((p) => p.status === t.id).length,
      })),
    [prescriptions],
  );

  const filtered = activeTab === 'all' ? prescriptions : prescriptions.filter((p) => p.status === activeTab);
  const reviewPages = useMemo(() => (reviewTarget ? getPrescriptionPages(reviewTarget) : []), [reviewTarget]);

  const closeReview = () => {
    setReviewTarget(null);
    setConfirmReject(false);
    setViewerIndex(null);
    setNote('');
  };

  const handleAction = async (action: 'approve' | 'reject' | 'clarify') => {
    if (!reviewTarget) return;
    const target = reviewTarget;
    const messages = {
      approve: { success: 'Prescription approved', failure: 'Could not approve the prescription. Please try again.' },
      reject: { success: 'Prescription rejected', failure: 'Could not reject the prescription. Please try again.' },
      clarify: { success: 'Clarification requested', failure: 'Could not request clarification. Please try again.' },
    }[action];
    const ok = await run(
      action,
      () => {
        if (action === 'approve') return adminPrescriptionService.approvePrescription(target.id, note || undefined);
        if (action === 'reject') return adminPrescriptionService.rejectPrescription(target.id, note || 'Rejected by pharmacist');
        return adminPrescriptionService.requestClarification(target.id, note || 'Additional information needed');
      },
      messages,
    );
    if (ok) {
      closeReview();
      refresh();
    } else if (action === 'reject') {
      // Leave the review open so the pharmacist can retry; just drop the confirmation.
      setConfirmReject(false);
    }
  };

  if (status === 'loading') return <AdminListSkeleton rows={5} toolbar={false} label="Loading prescriptions" />;
  if (status === 'error') return <AdminLoadError what="prescriptions" onRetry={retry} />;

  const columns: AdminColumn<Prescription>[] = [
    {
      id: 'patient',
      header: 'Patient',
      card: 'title',
      cell: (p) => (
        <div className="min-w-0">
          <p className="font-medium text-sm">{p.patientName}</p>
          <p className="text-xs text-muted-foreground break-all">{p.fileName}</p>
        </div>
      ),
    },
    { id: 'doctor', header: 'Doctor', hideBelowLg: true, cell: (p) => <span className="text-sm">{p.doctorName}</span> },
    { id: 'date', header: 'Date', hideBelowLg: true, cell: (p) => <span className="text-sm text-muted-foreground">{formatDate(p.createdAt)}</span> },
    { id: 'status', header: 'Status', cell: (p) => <PrescriptionStatusBadge status={p.status} /> },
    {
      id: 'action',
      header: 'Actions',
      card: 'actions',
      cell: (p) => (
        <Button
          variant="outline"
          size="sm"
          aria-label={`Review prescription for ${p.patientName}`}
          onClick={() => {
            setReviewTarget(p);
            setNote(p.pharmacistNote || '');
          }}
        >
          Review
        </Button>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader title="Prescriptions" description="Review uploaded prescriptions" />

      {prescriptions.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-10 w-10" />}
          title="No prescriptions yet"
          description="Prescriptions customers upload show up here for review."
        />
      ) : (
        <>
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} className="mb-4" />
          {filtered.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-10 w-10" />}
              title="No prescriptions found"
              description="Nothing in this tab right now."
              action={
                <Button variant="outline" onClick={() => setActiveTab('all')}>
                  Show all prescriptions
                </Button>
              }
            />
          ) : (
            <AdminDataTable label="Prescriptions" columns={columns} rows={filtered} rowKey={(p) => p.id} />
          )}
        </>
      )}

      <Modal isOpen={!!reviewTarget} onClose={isPending ? () => {} : closeReview} title="Review Prescription" size="lg">
        {reviewTarget && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-muted-foreground">Patient:</span> <span className="font-medium">{reviewTarget.patientName}</span></div>
              <div><span className="text-muted-foreground">Doctor:</span> <span className="font-medium">{reviewTarget.doctorName}</span></div>
              <div><span className="text-muted-foreground">Issue Date:</span> <span className="font-medium">{reviewTarget.issueDate}</span></div>
              <div><span className="text-muted-foreground">File:</span> <span className="font-medium">{reviewTarget.fileName}</span></div>
              {reviewTarget.orderId && <div className="col-span-2"><span className="text-muted-foreground">Linked Order:</span> <span className="font-mono font-medium">{reviewTarget.orderId}</span></div>}
            </div>
            {reviewPages.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {reviewPages.map((page, i, all) => (
                  <li key={`${page.fileName}-${i}`}>
                    <button
                      type="button"
                      onClick={() => setViewerIndex(i)}
                      aria-label={`View page ${i + 1} of ${all.length} full size`}
                      className="relative flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-border bg-muted hover:border-primary"
                    >
                      {page.mimeType === 'application/pdf' ? (
                        <FileText className="h-8 w-8 text-secondary" aria-hidden="true" />
                      ) : (
                        // Stored data URL (demo storage); CSP allows data: images.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={page.dataUrl} alt="" className="h-full w-full object-cover" />
                      )}
                      <ZoomIn className="absolute bottom-1 right-1 h-4 w-4 rounded bg-card/80 p-0.5 text-foreground" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {reviewTarget.notes && (
              <div className="text-sm"><span className="text-muted-foreground">Patient Notes:</span> <p className="mt-1">{reviewTarget.notes}</p></div>
            )}
            <Textarea label="Pharmacist Note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Add a note..." />
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button
                onClick={() => handleAction('approve')}
                isLoading={isPendingKey('approve')}
                disabled={isPending && !isPendingKey('approve')}
                variant="success"
              >
                <Check className="h-4 w-4" aria-hidden="true" /> Approve
              </Button>
              <Button variant="danger" onClick={() => setConfirmReject(true)} disabled={isPending}>
                <X className="h-4 w-4" aria-hidden="true" /> Reject
              </Button>
              <Button
                variant="outline"
                onClick={() => handleAction('clarify')}
                isLoading={isPendingKey('clarify')}
                disabled={isPending && !isPendingKey('clarify')}
              >
                <HelpCircle className="h-4 w-4" aria-hidden="true" /> Needs Clarification
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmReject && !!reviewTarget}
        title="Reject this prescription?"
        description={
          reviewTarget
            ? `The prescription for ${reviewTarget.patientName} will be marked rejected${
                reviewTarget.orderId ? ' and its linked order will be rejected too if it is waiting on review' : ''
              }. The customer will need to upload a new one.`
            : null
        }
        confirmLabel="Reject prescription"
        isLoading={isPendingKey('reject')}
        onConfirm={() => handleAction('reject')}
        onCancel={() => setConfirmReject(false)}
      />

      <PrescriptionImageDialog
        pages={reviewPages}
        index={reviewTarget ? viewerIndex : null}
        onIndexChange={setViewerIndex}
        onClose={() => setViewerIndex(null)}
      />
    </div>
  );
}
