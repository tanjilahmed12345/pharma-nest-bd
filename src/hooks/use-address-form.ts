'use client';

import { useMemo } from 'react';
import { divisions, districts, upazilas } from '@/lib/mock/seeds/bangladesh-geo';
import { SelectOption } from '@/types';
import { useLocale } from '@/lib/i18n/locale-context';

export function useAddressForm() {
  const locale = useLocale();
  // Stored values stay the English names (they key the delivery fee table); only the label follows the locale.
  const label = (item: { name: string; nameBn?: string }) => (locale === 'bn' && item.nameBn ? item.nameBn : item.name);

  const divisionOptions: SelectOption[] = useMemo(
    () => divisions.map((d) => ({ label: label(d), value: d.name })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale]
  );

  function getDistrictsForDivision(divisionName: string): SelectOption[] {
    if (!divisionName) return [];
    const div = divisions.find((d) => d.name === divisionName);
    if (!div) return [];
    return districts
      .filter((d) => d.divisionId === div.id)
      .map((d) => ({ label: label(d), value: d.name }));
  }

  function getUpazilasForDistrict(districtName: string): SelectOption[] {
    if (!districtName) return [];
    const dist = districts.find((d) => d.name === districtName);
    if (!dist) return [];
    return upazilas
      .filter((u) => u.districtId === dist.id)
      .map((u) => ({ label: label(u), value: u.name }));
  }

  return {
    divisionOptions,
    getDistrictsForDivision,
    getUpazilasForDistrict,
  };
}
