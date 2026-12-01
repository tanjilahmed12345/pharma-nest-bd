'use client';

import { useEffect, useRef, useState } from 'react';
import { useCurrentUser } from '@/hooks';
import { prescriptionService } from '@/services/prescription';
import { PrescriptionStatus } from '@/types';
import { PrescriptionUploader, type PrescriptionUploadData } from '@/components/prescription/prescription-uploader';
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { Card } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton, SkeletonGroup } from '@/components/ui/loading-skeleton';
import { useTranslation } from '@/lib/i18n/use-translation';
import { AppError } from '@/lib/utils/app-error';
import { CheckCircle2, ShieldCheck, Lock } from 'lucide-react';
import Link from 'next/link';

export function UploadPrescriptionContent() {
  const { t } = useTranslation();
  const { userId, isAuthenticated, isLoading } = useCurrentUser();
  const [isUploading, setIsUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const doneHeadingRef = useRef<HTMLHeadingElement>(null);

  // Move focus to the confirmation so screen reader users hear that the upload succeeded.
  useEffect(() => {
    if (uploaded) doneHeadingRef.current?.focus();
  }, [uploaded]);

  const handleSubmit = async (data: PrescriptionUploadData) => {
    // The uploader already validated the form; guest uploads are not possible (login gate below).
    if (!userId) return;
    setIsUploading(true);
    setErrors({});
    try {
      await prescriptionService.uploadPrescription({
        userId,
        imageUrl: data.imageUrl,
        pages: data.pages,
        fileName: data.fileName,
        patientName: data.patientName,
        doctorName: data.doctorName,
        issueDate: data.issueDate,
        notes: data.notes || undefined,
        status: PrescriptionStatus.PENDING,
      });
      setUploaded(true);
    } catch (e) {
      setErrors({
        form: e instanceof AppError && e.code === 'STORAGE_FULL' ? t('rx.err.storageFull') : t('rx.err.saveFailed'),
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="container-custom py-6">
      <Breadcrumb items={[{ label: t('nav.home'), href: '/' }, { label: t('nav.uploadRx') }]} className="mb-4" />

      <div className="max-w-xl mx-auto">
        <div className="text-center mb-6">
          <div className="h-14 w-14 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="h-7 w-7 text-primary" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold">{t('prescription.upload')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t('prescription.uploadDesc')}</p>
        </div>

        {!uploaded && (
          <Alert variant="info" className="mb-6">
            {t('prescription.reviewInfo')}
          </Alert>
        )}

        {isLoading ? (
          <Card className="text-center" padding="lg">
            <SkeletonGroup>
              <Skeleton className="h-10 w-10 rounded-full mx-auto mb-3" />
              <Skeleton className="h-5 w-40 mx-auto mb-2" />
              <Skeleton className="h-4 w-56 mx-auto" />
            </SkeletonGroup>
          </Card>
        ) : !isAuthenticated ? (
          <Card className="text-center" padding="lg">
            <Lock className="h-10 w-10 text-muted-foreground mx-auto mb-3" aria-hidden="true" />
            <h2 className="text-lg font-bold mb-2">{t('rx.login.title')}</h2>
            <p className="text-sm text-muted-foreground mb-4">{t('prescription.loginRequired')}</p>
            <Link href="/login"><Button>{t('rx.login.cta')}</Button></Link>
          </Card>
        ) : uploaded ? (
          <Card padding="lg">
            <div className="text-center">
              <CheckCircle2 className="h-12 w-12 text-success mx-auto mb-3" aria-hidden="true" />
              <h2 ref={doneHeadingRef} tabIndex={-1} className="text-lg font-bold mb-1 outline-none">{t('rx.done.title')}</h2>
              <p className="text-sm text-muted-foreground mb-4">{t('rx.done.intro')}</p>
            </div>
            <ol className="mb-6 space-y-3 text-sm">
              {(['rx.done.step1', 'rx.done.step2', 'rx.done.step3'] as const).map((key, i) => (
                <li key={key} className="flex gap-3">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <span className="text-foreground">{t(key)}</span>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link href="/account/prescriptions"><Button variant="outline">{t('rx.done.view')}</Button></Link>
              <Link href="/shop"><Button>{t('rx.done.shop')}</Button></Link>
            </div>
          </Card>
        ) : (
          <Card padding="lg">
            <PrescriptionUploader onSubmit={handleSubmit} isLoading={isUploading} errors={errors} />
          </Card>
        )}
      </div>
    </div>
  );
}
