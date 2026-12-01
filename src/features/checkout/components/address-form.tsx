'use client';

import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { addressSchema, AddressFormData } from '@/lib/validators';
import { useAddressForm } from '@/hooks/use-address-form';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useValidationMessage } from '@/lib/i18n/validation';

interface AddressFormProps {
  onSubmit: (data: AddressFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
  /** Start from an existing address (edit mode). Its district and upazila are kept as saved. */
  defaultValues?: Partial<AddressFormData>;
}

export function AddressForm({ onSubmit, onCancel, isLoading, defaultValues }: AddressFormProps) {
  const { t } = useTranslation();
  const tv = useValidationMessage();
  const { divisionOptions, getDistrictsForDivision, getUpazilasForDistrict } = useAddressForm();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<AddressFormData>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      alternatePhone: '',
      division: '',
      district: '',
      upazila: '',
      postcode: '',
      area: '',
      addressLine: '',
      houseFlat: '',
      landmark: '',
      deliveryNote: '',
      ...defaultValues,
    },
  });

  const selectedDivision = useWatch({ control, name: 'division' });
  const selectedDistrict = useWatch({ control, name: 'district' });

  const districtOptions = getDistrictsForDivision(selectedDivision);
  const upazilaOptions = getUpazilasForDistrict(selectedDistrict);

  // Clear the dependent selects only when the user picks a different parent. This runs from the
  // select's own change event, never on mount, so editing a saved address keeps its district.
  const divisionField = register('division', {
    onChange: () => {
      setValue('district', '');
      setValue('upazila', '');
    },
  });
  const districtField = register('district', { onChange: () => setValue('upazila', '') });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label={t('address.fullName')}
          placeholder={t('address.fullNamePh')}
          error={tv(errors.fullName?.message)}
          {...register('fullName')}
        />
        <Input
          label={t('address.phone')}
          placeholder="01XXXXXXXXX"
          error={tv(errors.phone?.message)}
          {...register('phone')}
        />
      </div>

      <Input
        label={t('address.altPhone')}
        placeholder="01XXXXXXXXX"
        error={tv(errors.alternatePhone?.message)}
        {...register('alternatePhone')}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Select
          label={t('address.division')}
          options={divisionOptions}
          placeholder={t('address.selectDivision')}
          error={tv(errors.division?.message)}
          {...divisionField}
        />
        <Select
          label={t('address.district')}
          options={districtOptions}
          placeholder={t('address.selectDistrict')}
          error={tv(errors.district?.message)}
          disabled={!selectedDivision}
          {...districtField}
        />
        <Select
          label={t('address.upazila')}
          options={upazilaOptions}
          placeholder={t('address.selectUpazila')}
          error={tv(errors.upazila?.message)}
          disabled={!selectedDistrict}
          {...register('upazila')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label={t('address.postcode')}
          placeholder={t('address.postcodePh')}
          error={tv(errors.postcode?.message)}
          {...register('postcode')}
        />
        <Input
          label={t('address.area')}
          placeholder={t('address.areaPh')}
          error={tv(errors.area?.message)}
          {...register('area')}
        />
      </div>

      <Input
        label={t('address.addressLine')}
        placeholder={t('address.addressLinePh')}
        error={tv(errors.addressLine?.message)}
        {...register('addressLine')}
      />

      <Input
        label={t('address.houseFlat')}
        placeholder={t('address.houseFlatPh')}
        error={tv(errors.houseFlat?.message)}
        {...register('houseFlat')}
      />

      <Input
        label={t('address.landmark')}
        placeholder={t('address.landmarkPh')}
        {...register('landmark')}
      />

      <Textarea
        label={t('address.note')}
        placeholder={t('address.notePh')}
        rows={2}
        {...register('deliveryNote')}
      />

      <div className="flex items-center justify-between pt-2">
        <div className="flex gap-3">
          <Button type="submit" isLoading={isLoading}>
            {t('address.save')}
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </div>
      </div>
    </form>
  );
}
