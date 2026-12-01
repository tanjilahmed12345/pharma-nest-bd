'use client';

import { useState } from 'react';
import { PrescriptionStatus } from '@/types';
import { prescriptionService } from '@/services/prescription';
import { PrescriptionUploader, type PrescriptionUploadData } from '@/components/prescription/prescription-uploader';
import { AppError } from '@/lib/utils/app-error';
import { useTranslation } from '@/lib/i18n/use-translation';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';

interface CheckoutPrescriptionStepProps {
  userId: string;
  prescriptionId: string | null;
  onSetPrescription: (id: string) => void;
  onContinue: () => void;
  onBack: () => void;
  canProceed: boolean;
}

export function CheckoutPrescriptionStep({
  userId,
  prescriptionId,
  onSetPrescription,
  onContinue,
  onBack,
  canProceed,
}: CheckoutPrescriptionStepProps) {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});

  const handleUpload = async (data: PrescriptionUploadData) => {
    // The uploader validates the form (file, patient name, consent) before calling this.
    setIsUploading(true);
    setUploadErrors({});
    try {
      const prescription = await prescriptionService.uploadPrescription({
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
      onSetPrescription(prescription.id);
    } catch (e) {
      setUploadErrors({
        form:
          e instanceof AppError && e.code === 'STORAGE_FULL'
            ? t('rx.err.storageFull')
            : t('rx.err.saveFailed'),
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold mb-1">Prescription Upload</h2>
        <p className="text-sm text-muted-foreground">
          Your order contains prescription medicines. Please upload a valid prescription.
        </p>
      </div>

      <Alert variant="warning">
        A licensed pharmacist will review your prescription before processing the order. Please ensure the prescription is clear and legible.
      </Alert>

      {prescriptionId ? (
        <div className="flex items-center gap-3 p-4 bg-success/10 rounded-xl border border-success/20">
          <CheckCircle2 className="h-6 w-6 text-success shrink-0" />
          <div>
            <p className="text-sm font-semibold text-foreground">Prescription Uploaded</p>
            <p className="text-xs text-muted-foreground">Your prescription has been submitted for review.</p>
          </div>
        </div>
      ) : (
        <PrescriptionUploader
          onSubmit={handleUpload}
          isLoading={isUploading}
          errors={uploadErrors}
        />
      )}

      <div className="flex justify-between pt-2">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <Button onClick={onContinue} disabled={!canProceed}>
          Continue to Payment
        </Button>
      </div>
    </div>
  );
}
