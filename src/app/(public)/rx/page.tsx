import { FilteredCatalogContent } from '@/features/catalog/components/filtered-catalog-content';

export const metadata = {
  title: 'Prescription Medicines',
  description: 'Prescription medicines, dispensed after pharmacist verification of your prescription.',
};

export default function RxPage() {
  return (
    <FilteredCatalogContent
      title="nav.prescriptionMedicines"
      subtitle="catalog.rxSubtitle"
      breadcrumbs={[
        { label: 'nav.home', href: '/' },
        { label: 'nav.prescriptionMedicines' },
      ]}
      baseFilters={{ isPrescriptionRequired: true }}
      alert={{
        variant: 'warning',
        message: 'catalog.rxAlert',
      }}
    />
  );
}
