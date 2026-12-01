'use client';

import { useCallback, useState } from 'react';
import { useCurrentUser } from '@/hooks';
import { useLoad } from '@/hooks/use-load';
import { addressService } from '@/services/address';
import { useToastStore } from '@/store/toast.store';
import { useTranslation } from '@/lib/i18n/use-translation';
import { Address } from '@/types';
import { AddressFormData } from '@/lib/validators';
import { AddressListCard } from '@/components/address/address-list-card';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton, SkeletonGroup } from '@/components/ui/loading-skeleton';
import { AddressForm } from '@/features/checkout/components/address-form';
import { MapPin, Plus } from 'lucide-react';

type FormTarget = { mode: 'add' } | { mode: 'edit'; address: Address } | null;

export function AccountAddressesContent() {
  const { t } = useTranslation();
  const { userId } = useCurrentUser();
  const addToast = useToastStore((s) => s.addToast);
  const [form, setForm] = useState<FormTarget>(null);
  const [isSaving, setIsSaving] = useState(false);

  const loader = useCallback(() => addressService.getAddresses(userId!), [userId]);
  const { data, isLoading, error, reload } = useLoad(loader, !!userId);
  const addresses = data ?? [];

  const guarded = async (action: () => Promise<void>, successMessage?: string) => {
    try {
      await action();
      reload();
      if (successMessage) addToast(successMessage);
    } catch {
      addToast(t('acctAddr.actionFailed'), 'error');
    }
  };

  const handleSave = async (values: AddressFormData) => {
    if (!userId || !form) return;
    setIsSaving(true);
    const payload = {
      ...values,
      alternatePhone: values.alternatePhone || '',
      landmark: values.landmark || '',
      deliveryNote: values.deliveryNote || '',
    };
    await guarded(async () => {
      if (form.mode === 'edit') {
        await addressService.updateAddress(form.address.id, payload);
      } else {
        await addressService.createAddress({ ...payload, userId, isDefault: addresses.length === 0 });
      }
      setForm(null);
    }, t('acctAddr.saved'));
    setIsSaving(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('acctAddr.title')}</h1>
        {!isLoading && !error && (
          <Button size="sm" onClick={() => setForm({ mode: 'add' })}>
            <Plus className="h-4 w-4" aria-hidden="true" /> {t('acctAddr.add')}
          </Button>
        )}
      </div>

      {isLoading ? (
        <SkeletonGroup label={t('common.loading')} className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </SkeletonGroup>
      ) : error ? (
        <ErrorState
          title={t('acctAddr.loadError')}
          description={t('orderList.loadErrorDesc')}
          retryLabel={t('common.retry')}
          onRetry={reload}
        />
      ) : addresses.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-12 w-12" />}
          title={t('acctAddr.emptyTitle')}
          description={t('acctAddr.emptyDesc')}
          action={<Button onClick={() => setForm({ mode: 'add' })}>{t('acctAddr.add')}</Button>}
        />
      ) : (
        <div className="space-y-3">
          {addresses.map((addr) => (
            <AddressListCard
              key={addr.id}
              address={addr}
              onEdit={() => setForm({ mode: 'edit', address: addr })}
              onDelete={() => guarded(() => addressService.deleteAddress(addr.id), t('acctAddr.deleted'))}
              onMakeDefault={() => guarded(() => addressService.setDefaultAddress(userId!, addr.id))}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={form !== null}
        onClose={() => setForm(null)}
        title={form?.mode === 'edit' ? t('acctAddr.editTitle') : t('acctAddr.addTitle')}
        size="lg"
      >
        {form && (
          <AddressForm
            key={form.mode === 'edit' ? form.address.id : 'new'}
            defaultValues={form.mode === 'edit' ? form.address : undefined}
            onSubmit={handleSave}
            onCancel={() => setForm(null)}
            isLoading={isSaving}
          />
        )}
      </Modal>
    </div>
  );
}
