import { FilteredCatalogContent } from '@/features/catalog/components/filtered-catalog-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.prescriptionMedicines', 'meta.rxDesc');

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
