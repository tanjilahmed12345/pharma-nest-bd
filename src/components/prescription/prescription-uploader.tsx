'use client';

import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { useTranslation } from '@/lib/i18n/use-translation';
import type { PrescriptionPage } from '@/types';
import { PrescriptionFilePicker } from './prescription-file-picker';
import { usePrescriptionFiles } from './use-prescription-files';
import type { ProcessFile } from './prescription-image';

export interface PrescriptionUploadData {
  patientName: string;
  doctorName: string;
  /** YYYY-MM-DD; defaults to today when the user leaves it empty. */
  issueDate: string;
  notes: string;
  /** Name of the first page (kept for list views). */
  fileName: string;
  /** Data URL of the first page (kept for older consumers). */
  imageUrl: string;
  pages: PrescriptionPage[];
}

export interface PrescriptionUploaderProps {
  /** Called only with valid data (a ready file, patient name and consent). Throwing or rejecting is the caller's to handle. */
  onSubmit: (data: PrescriptionUploadData) => void | Promise<void>;
  isLoading?: boolean;
  /** Server/caller errors by field; `form` is shown above the submit button. */
  errors?: Record<string, string>;
  /** Test seam: replaces the canvas/FileReader pipeline. */
  processFile?: ProcessFile;
}

interface FieldErrors {
  files?: string;
  patientName?: string;
  consent?: string;
  form?: string;
}

const todayISO = () => new Date().toISOString().slice(0, 10);

export function PrescriptionUploader({ onSubmit, isLoading, errors, processFile }: PrescriptionUploaderProps) {
  const { t } = useTranslation();
  const files = usePrescriptionFiles(processFile);
  const [patientName, setPatientName] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [consent, setConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const patientRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);

  const clear = (key: keyof FieldErrors) =>
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ready = files.items.filter((i) => i.status === 'ready' && i.page);
    const next: FieldErrors = {};

    if (files.isProcessing) next.files = t('rx.err.wait');
    else if (ready.length === 0) next.files = t('rx.err.noFile');
    if (!patientName.trim()) next.patientName = t('rx.err.patient');
    if (!consent) next.consent = t('rx.err.consent');

    setFieldErrors(next);
    if (next.files) return fileInputRef.current?.focus();
    if (next.patientName) return patientRef.current?.focus();
    if (next.consent) return consentRef.current?.focus();

    const pages: PrescriptionPage[] = ready.map((item) => ({
      fileName: item.name,
      mimeType: item.page!.mimeType,
      size: item.page!.size,
      dataUrl: item.page!.dataUrl,
    }));
    await onSubmit({
      patientName: patientName.trim(),
      doctorName: doctorName.trim(),
      issueDate: issueDate || todayISO(),
      notes: notes.trim(),
      fileName: pages[0].fileName,
      imageUrl: pages[0].dataUrl,
      pages,
    });
  };

  const patientError = fieldErrors.patientName ?? errors?.patientName;
  const consentError = fieldErrors.consent ?? errors?.consent;
  const formError = errors?.form ?? fieldErrors.form;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <PrescriptionFilePicker
        ref={fileInputRef}
        items={files.items}
        problems={files.problems}
        onAddFiles={(list) => {
          clear('files');
          void files.addFiles(list);
        }}
        onRemove={files.removeFile}
        error={fieldErrors.files ?? errors?.fileName}
        disabled={isLoading}
      />

      <Input
        ref={patientRef}
        label={t('rx.form.patient')}
        required
        value={patientName}
        onChange={(e) => {
          setPatientName(e.target.value);
          clear('patientName');
        }}
        placeholder={t('rx.form.patientPh')}
        autoComplete="name"
        error={patientError}
      />

      <Input
        label={t('rx.form.doctor')}
        value={doctorName}
        onChange={(e) => setDoctorName(e.target.value)}
        placeholder={t('rx.form.doctorPh')}
        error={errors?.doctorName}
      />

      <Input
        label={t('rx.form.issueDate')}
        type="date"
        max={todayISO()}
        value={issueDate}
        onChange={(e) => setIssueDate(e.target.value)}
        error={errors?.issueDate}
      />

      <Textarea
        label={t('rx.form.notes')}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={t('rx.form.notesPh')}
        rows={3}
      />

      <div>
        <Checkbox
          ref={consentRef}
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            clear('consent');
          }}
          label={t('rx.form.consent')}
          aria-invalid={consentError ? true : undefined}
          aria-describedby={consentError ? 'rx-consent-error' : undefined}
        />
        {consentError && (
          <p id="rx-consent-error" role="alert" className="mt-1 text-sm text-danger">
            {consentError}
          </p>
        )}
      </div>

      {formError && <Alert variant="danger">{formError}</Alert>}

      <Button type="submit" fullWidth isLoading={isLoading} disabled={files.isProcessing}>
        {!isLoading && <Upload className="h-4 w-4" aria-hidden="true" />}
        {isLoading ? t('rx.form.submitting') : t('prescription.upload')}
      </Button>
    </form>
  );
}
