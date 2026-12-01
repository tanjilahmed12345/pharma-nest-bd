'use client';

import { Prescription, PrescriptionStatus } from '@/types';
import { Card } from '@/components/ui/card';
import { PrescriptionStatusBadge } from './prescription-status-badge';
import { formatDate } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n/use-translation';
import { FileText, User, Stethoscope, Calendar, RefreshCw } from 'lucide-react';
import { getPrescriptionPages } from './prescription-pages';
import { interpolate } from './prescription-files';

export interface PrescriptionCardProps {
  prescription: Prescription;
  onReview?: () => void;
  onRefill?: (prescriptionId: string) => void;
  isRefilling?: boolean;
  /** Opens the full-size viewer at the given page index. Thumbnails are plain images when omitted. */
  onViewPage?: (pageIndex: number) => void;
}

export function PrescriptionCard({ prescription, onReview, onRefill, isRefilling, onViewPage }: PrescriptionCardProps) {
  const { t } = useTranslation();
  const canRefill = prescription.status === PrescriptionStatus.APPROVED && onRefill;
  const pages = getPrescriptionPages(prescription);

  return (
    <Card hover padding="md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="h-10 w-10 bg-secondary/10 rounded-lg flex items-center justify-center shrink-0">
            <FileText className="h-5 w-5 text-secondary" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{prescription.fileName}</p>
            <p className="text-xs text-muted-foreground">
              {interpolate(t('rx.card.uploaded'), { date: formatDate(prescription.createdAt) })}
            </p>
          </div>
        </div>
        <PrescriptionStatusBadge status={prescription.status} className="shrink-0" />
      </div>

      {pages.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {pages.map((page, i) => {
            const label = interpolate(t('rx.card.viewPage'), { n: i + 1, total: pages.length });
            const isPdf = page.mimeType === 'application/pdf';
            const face = isPdf ? (
              <FileText className="h-7 w-7 text-secondary" aria-hidden="true" />
            ) : (
              // Stored data URL (demo storage); CSP allows data: images.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={page.dataUrl} alt={onViewPage ? '' : label} className="h-full w-full object-cover" />
            );
            return (
              <li key={`${page.fileName}-${i}`}>
                {onViewPage ? (
                  <button
                    type="button"
                    onClick={() => onViewPage(i)}
                    aria-label={label}
                    className="flex h-16 w-16 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-border bg-muted transition-colors hover:border-primary"
                  >
                    {face}
                  </button>
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                    {face}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-muted-foreground sm:grid-cols-2">
        <span className="flex items-center gap-1"><User className="h-3 w-3" aria-hidden="true" /> {prescription.patientName}</span>
        <span className="flex items-center gap-1">
          <Stethoscope className="h-3 w-3" aria-hidden="true" /> {prescription.doctorName || t('rx.card.noDoctor')}
        </span>
        <span className="flex items-center gap-1">
          <Calendar className="h-3 w-3" aria-hidden="true" /> {interpolate(t('rx.card.issued'), { date: prescription.issueDate })}
        </span>
      </div>

      {prescription.pharmacistNote && (
        <div className="mt-3 p-2 bg-muted rounded-lg text-xs">
          <span className="font-medium">{t('rx.card.note')}</span>
          {prescription.pharmacistNote}
        </div>
      )}

      <div className="mt-3 flex items-center gap-3">
        {onReview && (
          <button onClick={onReview} className="text-xs text-primary font-medium hover:underline">
            Review Details
          </button>
        )}
        {canRefill && (
          <button
            onClick={() => onRefill(prescription.id)}
            disabled={isRefilling}
            className="inline-flex items-center gap-1 text-xs font-medium text-primary bg-primary/5 hover:bg-primary/10 px-2.5 py-1.5 pointer-coarse:min-h-11 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${isRefilling ? 'animate-spin' : ''}`} aria-hidden="true" />
            {t('prescription.refill')}
          </button>
        )}
      </div>
    </Card>
  );
}
