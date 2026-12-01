'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useCurrentUser } from '@/hooks';
import { prescriptionService } from '@/services/prescription';
import { Prescription } from '@/types';
import { PrescriptionCard } from '@/components/prescription/prescription-card';
import { PrescriptionImageDialog } from '@/components/prescription/prescription-image-dialog';
import { getPrescriptionPages } from '@/components/prescription/prescription-pages';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/loading-skeleton';
import { useTranslation } from '@/lib/i18n/use-translation';
import { FileText, Upload } from 'lucide-react';

export function AccountPrescriptionsContent() {
  const { t } = useTranslation();
  const { userId } = useCurrentUser();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [refillingId, setRefillingId] = useState<string | null>(null);
  const [refillSuccess, setRefillSuccess] = useState(false);
  const [refillFailed, setRefillFailed] = useState(false);
  const [viewer, setViewer] = useState<{ id: string; index: number } | null>(null);

  const loadPrescriptions = useCallback(() => {
    if (!userId) return;
    setLoadFailed(false);
    prescriptionService
      .getPrescriptions(userId)
      .then(setPrescriptions)
      .catch(() => setLoadFailed(true))
      .finally(() => setIsLoading(false));
  }, [userId]);

  useEffect(() => {
    loadPrescriptions();
  }, [loadPrescriptions]);

  const handleRefill = async (prescriptionId: string) => {
    setRefillingId(prescriptionId);
    setRefillSuccess(false);
    setRefillFailed(false);
    try {
      await prescriptionService.requestRefill(prescriptionId);
      setRefillSuccess(true);
      loadPrescriptions();
      setTimeout(() => setRefillSuccess(false), 4000);
    } catch {
      setRefillFailed(true);
    } finally {
      setRefillingId(null);
    }
  };

  if (isLoading) {
    return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>;
  }

  const viewerPrescription = viewer ? prescriptions.find((p) => p.id === viewer.id) : undefined;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('rx.acct.title')}</h1>
        <Link href="/upload-prescription">
          <Button size="sm"><Upload className="h-4 w-4" aria-hidden="true" /> {t('prescription.uploadNew')}</Button>
        </Link>
      </div>

      {refillSuccess && <Alert variant="success">{t('rx.acct.refillOk')}</Alert>}
      {refillFailed && <Alert variant="danger">{t('rx.acct.refillFail')}</Alert>}

      {loadFailed ? (
        <ErrorState
          title={t('rx.acct.loadError')}
          onRetry={() => {
            setIsLoading(true);
            loadPrescriptions();
          }}
          retryLabel={t('rx.acct.retry')}
        />
      ) : prescriptions.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-12 w-12" />}
          title={t('rx.acct.emptyTitle')}
          description={t('rx.acct.emptyDesc')}
          action={<Link href="/upload-prescription"><Button>{t('prescription.upload')}</Button></Link>}
        />
      ) : (
        <div className="space-y-3">
          {prescriptions.map((p) => (
            <PrescriptionCard
              key={p.id}
              prescription={p}
              onRefill={handleRefill}
              isRefilling={refillingId === p.id}
              onViewPage={(index) => setViewer({ id: p.id, index })}
            />
          ))}
        </div>
      )}

      <PrescriptionImageDialog
        pages={viewerPrescription ? getPrescriptionPages(viewerPrescription) : []}
        index={viewer ? viewer.index : null}
        onIndexChange={(index) => setViewer((v) => (v ? { ...v, index } : v))}
        onClose={() => setViewer(null)}
      />
    </div>
  );
}
