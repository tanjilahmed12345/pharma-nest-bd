'use client';

import { useState } from 'react';
import { PaymentMethod } from '@/types';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/lib/i18n/use-translation';
import { interpolate } from '@/lib/i18n/format';
import { type TranslationKey } from '@/lib/i18n/translations';
import { TRXID_EXAMPLES, normalizeTrxId, validateTrxId, type TrxIdError } from '@/lib/validators/trxid';
import { ListChecks } from 'lucide-react';

const METHOD_NAMES: Record<string, string> = { bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket' };

const ERROR_KEYS: Record<TrxIdError, TranslationKey> = {
  required: 'trxId.errRequired',
  characters: 'trxId.errChars',
  length: 'trxId.errLength',
};

export interface TrxIdFieldProps {
  method: PaymentMethod;
  value: string;
  onChange: (value: string) => void;
}

/**
 * Transaction ID input for bKash, Nagad and Rocket: step-by-step guidance, an example of the
 * format, and live validation (8 to 12 letters or digits; typed text is shown in capitals).
 */
export function TrxIdField({ method, value, onChange }: TrxIdFieldProps) {
  const { t } = useTranslation();
  const [touched, setTouched] = useState(false);

  const name = METHOD_NAMES[method] ?? method;
  const example = TRXID_EXAMPLES[method as keyof typeof TRXID_EXAMPLES] ?? TRXID_EXAMPLES.bkash;
  const problem = validateTrxId(value);
  // Show a problem once the customer has typed something or left the field; an untouched empty field stays calm.
  const error = problem && (touched || value.length > 0) ? t(ERROR_KEYS[problem]) : undefined;

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-border bg-muted/50 p-3">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
          <ListChecks className="h-4 w-4 text-primary" aria-hidden="true" /> {t('trxId.guideTitle')}
        </p>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>{interpolate(t('trxId.step1'), { method: name })}</li>
          <li>{interpolate(t('trxId.step2'), { method: name })}</li>
          <li>{t('trxId.step3')}</li>
        </ol>
        <p className="mt-2 text-sm">
          {interpolate(t('trxId.example'), { example: '' })}
          <code className="rounded bg-card px-1.5 py-0.5 font-mono font-semibold tracking-wide text-foreground">{example}</code>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{t('trxId.exampleNote')}</p>
      </div>

      <Input
        label={t('trxId.label')}
        required
        value={value}
        onChange={(e) => onChange(normalizeTrxId(e.target.value))}
        onBlur={() => setTouched(true)}
        placeholder={interpolate(t('trxId.placeholder'), { example })}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="font-mono uppercase tracking-wide"
        hint={t('trxId.hint')}
        error={error}
      />
    </div>
  );
}
