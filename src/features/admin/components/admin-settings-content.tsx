'use client';

import { useState } from 'react';
import { StoreSettings } from '@/types';
import { settingsService } from '@/services/settings';
import { AdminPageHeader } from './admin-page-header';
import { AdminDetailSkeleton, AdminLoadError } from '@/components/admin/admin-states';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAdminData } from '../hooks/use-admin-data';
import { useAdminAction } from '../hooks/use-admin-action';
import { Save, Store, Wallet, Truck } from 'lucide-react';

const loadSettings = () => settingsService.getSettings();

type TextKey = 'storeName' | 'storeEmail' | 'storePhone' | 'storeAddress' | 'bkashMerchant' | 'nagadMerchant' | 'rocketMerchant' | 'currencySymbol';
type NumberKey = 'deliveryCharge' | 'freeDeliveryThreshold';

/** Number fields stay strings while editing so clearing the box does not snap to 0. */
type Draft = Pick<StoreSettings, TextKey> & Record<NumberKey, string>;
type Errors = Partial<Record<TextKey | NumberKey, string>>;

function toDraft(s: StoreSettings): Draft {
  return {
    storeName: s.storeName,
    storeEmail: s.storeEmail,
    storePhone: s.storePhone,
    storeAddress: s.storeAddress,
    bkashMerchant: s.bkashMerchant,
    nagadMerchant: s.nagadMerchant,
    rocketMerchant: s.rocketMerchant,
    currencySymbol: s.currencySymbol,
    deliveryCharge: String(s.deliveryCharge),
    freeDeliveryThreshold: String(s.freeDeliveryThreshold),
  };
}

function validate(d: Draft): Errors {
  const errors: Errors = {};
  if (!d.storeName.trim()) errors.storeName = 'Enter the store name';
  if (d.storeEmail.trim() && !/^\S+@\S+\.\S+$/.test(d.storeEmail.trim())) errors.storeEmail = 'Enter a valid email address';
  for (const key of ['deliveryCharge', 'freeDeliveryThreshold'] as const) {
    const n = Number(d[key]);
    if (d[key].trim() === '' || !Number.isFinite(n) || n < 0) errors[key] = 'Enter a number, 0 or more';
  }
  return errors;
}

function SettingsForm({ initial }: { initial: StoreSettings }) {
  const { run, pendingKey } = useAdminAction();
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [errors, setErrors] = useState<Errors>({});

  const set = (key: TextKey | NumberKey, value: string) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const text = (key: TextKey, label: string, extra?: { type?: string; inputMode?: 'tel' | 'email' }) => (
    <Input label={label} value={draft[key]} error={errors[key]} onChange={(e) => set(key, e.target.value)} {...extra} />
  );
  const number = (key: NumberKey, label: string) => (
    <Input label={label} type="number" inputMode="decimal" min={0} value={draft[key]} error={errors[key]} onChange={(e) => set(key, e.target.value)} />
  );

  const handleSave = async () => {
    const found = validate(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    await run(
      'save',
      () =>
        settingsService.updateSettings({
          ...draft,
          deliveryCharge: Number(draft.deliveryCharge),
          freeDeliveryThreshold: Number(draft.freeDeliveryThreshold),
        }),
      { success: 'Settings saved', failure: 'Could not save the settings. Please try again.' },
    );
  };

  return (
    <form
      noValidate
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        void handleSave();
      }}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Card padding="lg">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <Store className="h-4 w-4 text-primary" aria-hidden="true" /> Store Information
          </h2>
          <div className="space-y-4">
            {text('storeName', 'Store Name')}
            {text('storeEmail', 'Email', { type: 'email', inputMode: 'email' })}
            {text('storePhone', 'Phone', { type: 'tel', inputMode: 'tel' })}
            {text('storeAddress', 'Address')}
          </div>
        </Card>

        <Card padding="lg">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <Wallet className="h-4 w-4 text-primary" aria-hidden="true" /> Payment Settings
          </h2>
          <div className="space-y-4">
            {text('bkashMerchant', 'bKash Merchant Number', { inputMode: 'tel' })}
            {text('nagadMerchant', 'Nagad Merchant Number', { inputMode: 'tel' })}
            {text('rocketMerchant', 'Rocket Merchant Number', { inputMode: 'tel' })}
          </div>
        </Card>

        <Card padding="lg">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">
            <Truck className="h-4 w-4 text-primary" aria-hidden="true" /> Delivery Settings
          </h2>
          <div className="space-y-4">
            {number('deliveryCharge', 'Delivery Charge (BDT)')}
            {number('freeDeliveryThreshold', 'Free Delivery Threshold (BDT)')}
            {text('currencySymbol', 'Currency Symbol')}
          </div>
        </Card>
      </div>

      <Button type="submit" isLoading={pendingKey === 'save'} size="lg" className="w-full sm:w-auto">
        <Save className="h-4 w-4" aria-hidden="true" /> Save Settings
      </Button>
    </form>
  );
}

export function AdminSettingsContent() {
  const { data, status, retry } = useAdminData(loadSettings);

  if (status === 'loading') return <AdminDetailSkeleton label="Loading settings" />;
  if (status === 'error' || !data) return <AdminLoadError what="settings" onRetry={retry} />;

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Settings" description="Manage store configuration" className="mb-0" />
      <SettingsForm initial={data} />
    </div>
  );
}
