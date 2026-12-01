'use client';

import { forwardRef, useId, useRef, useState } from 'react';
import { Camera, FileText, Loader2, Upload, X } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n/use-translation';
import type { TranslationKey } from '@/lib/i18n/translations';
import {
  ACCEPT_ATTRIBUTE,
  MAX_FILES,
  MAX_FILE_BYTES,
  formatFileSize,
  interpolate,
} from './prescription-files';
import type { FileProblem, PrescriptionFileItem } from './use-prescription-files';

export interface PrescriptionFilePickerProps {
  items: PrescriptionFileItem[];
  problems: FileProblem[];
  onAddFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
  /** Form-level error shown under the zone (for example "add at least one file"). */
  error?: string;
  disabled?: boolean;
}

const PROBLEM_KEYS: Record<FileProblem['code'], TranslationKey> = {
  empty: 'rx.err.empty',
  too_large: 'rx.err.tooLarge',
  bad_type: 'rx.err.badType',
  too_many: 'rx.err.tooMany',
  duplicate: 'rx.err.duplicate',
  decode: 'rx.err.decode',
};

/**
 * The file input is a real, visually hidden (sr-only) <input type="file">, so it is
 * focusable and keyboard operable; the dashed label is the drop zone and shows a focus
 * ring when the input has keyboard focus.
 */
export const PrescriptionFilePicker = forwardRef<HTMLInputElement, PrescriptionFilePickerProps>(
  function PrescriptionFilePicker({ items, problems, onAddFiles, onRemove, error, disabled }, inputRef) {
    const { t } = useTranslation();
    const inputId = useId();
    const messageId = `${inputId}-message`;
    const cameraRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);

    const full = items.length >= MAX_FILES;
    const processing = items.some((i) => i.status === 'processing');
    const readyCount = items.filter((i) => i.status === 'ready').length;
    const maxMb = MAX_FILE_BYTES / (1024 * 1024);

    const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files ?? []);
      // Reset so picking the same file again (after removing it) still fires change.
      e.target.value = '';
      if (files.length > 0) onAddFiles(files);
    };

    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      if (disabled) return;
      const files = Array.from(e.dataTransfer.files ?? []);
      if (files.length > 0) onAddFiles(files);
    };

    const problemText = (p: FileProblem) =>
      interpolate(t(PROBLEM_KEYS[p.code]), { name: p.fileName, size: maxMb, count: MAX_FILES });

    const hasError = problems.length > 0 || Boolean(error);

    return (
      <div>
        <span id={`${inputId}-label`} className="mb-1.5 block text-sm font-medium text-foreground">
          {t('rx.drop.label')}
          <span className="ml-0.5 text-danger" aria-hidden="true">
            *
          </span>
        </span>

        <label
          htmlFor={inputId}
          onDragEnter={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragOver={(e) => {
            // Required for the browser to allow dropping.
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
          }}
          onDrop={handleDrop}
          data-dragging={dragging || undefined}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors',
            'has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring',
            dragging
              ? 'border-primary bg-primary/10'
              : readyCount > 0
                ? 'border-primary/50 bg-primary/5 hover:border-primary'
                : 'border-border-strong hover:border-primary hover:bg-muted/50',
            hasError && !dragging && 'border-danger',
            (disabled || full) && 'cursor-not-allowed opacity-60'
          )}
        >
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            multiple
            accept={ACCEPT_ATTRIBUTE}
            onChange={handleInput}
            disabled={disabled || full}
            aria-labelledby={`${inputId}-label`}
            aria-describedby={hasError ? `${inputId}-hint ${messageId}` : `${inputId}-hint`}
            aria-invalid={hasError || undefined}
            className="sr-only"
          />
          <Upload className={cn('h-8 w-8', dragging ? 'text-primary' : 'text-muted-foreground')} aria-hidden="true" />
          {dragging ? (
            <p className="text-sm font-medium text-primary">{t('rx.drop.dragOver')}</p>
          ) : (
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-primary">{t('rx.drop.click')}</span> {t('rx.drop.orDrag')}
            </p>
          )}
          <p id={`${inputId}-hint`} className="text-xs text-muted-foreground">
            {interpolate(t('rx.drop.hint'), { size: maxMb, count: MAX_FILES })}
          </p>
        </label>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground" aria-hidden="true">
            {interpolate(t('rx.drop.ready'), { count: items.length, max: MAX_FILES })}
          </p>
          {/* Camera capture only makes sense on touch devices; desktop browsers ignore `capture`. */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || full}
            onClick={() => cameraRef.current?.click()}
            className="hidden pointer-coarse:inline-flex"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            {t('rx.drop.takePhoto')}
          </Button>
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleInput}
            tabIndex={-1}
            aria-hidden="true"
            className="hidden"
          />
        </div>

        {/* Announces progress to assistive tech without moving focus. */}
        <p role="status" aria-live="polite" className="sr-only">
          {processing
            ? t('rx.drop.processing')
            : items.length > 0
              ? interpolate(t('rx.drop.ready'), { count: readyCount, max: MAX_FILES })
              : ''}
        </p>

        {hasError && (
          <div id={messageId} className="mt-3">
            <Alert variant="danger">
              {problems.length + (error ? 1 : 0) === 1 ? (
                <p>{error ?? problemText(problems[0])}</p>
              ) : (
                <ul className="list-disc space-y-1 pl-4">
                  {error && <li>{error}</li>}
                  {problems.map((p, i) => (
                    <li key={`${p.fileName}-${p.code}-${i}`}>{problemText(p)}</li>
                  ))}
                </ul>
              )}
            </Alert>
          </div>
        )}

        {items.length > 0 && (
          <ul className="mt-3 space-y-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-3 rounded-lg border border-border bg-card p-2"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                  {item.kind === 'pdf' ? (
                    <FileText className="h-7 w-7 text-secondary" aria-hidden="true" />
                  ) : item.previewUrl || item.page ? (
                    // Object/data URLs are not optimisable by next/image, and the CSP only allows blob: and data:.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl ?? item.page?.dataUrl}
                      alt={interpolate(t('rx.file.preview'), { name: item.name })}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FileText className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{item.name}</p>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    {item.status === 'processing' ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        {t('rx.file.processing')}
                      </>
                    ) : item.kind === 'pdf' ? (
                      <>
                        {t('rx.file.pdf')} · {formatFileSize(item.size)}
                      </>
                    ) : (
                      formatFileSize(item.size)
                    )}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(item.id)}
                  disabled={disabled}
                  aria-label={interpolate(t('rx.file.remove'), { name: item.name })}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
);
