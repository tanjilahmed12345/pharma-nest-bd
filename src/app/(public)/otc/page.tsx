import { FilteredCatalogContent } from '@/features/catalog/components/filtered-catalog-content';

export const metadata = {
  title: 'OTC Medicines',
  description: 'Over-the-counter medicines available without a prescription.',
};

export default function OtcPage() {
  return (
    <FilteredCatalogContent
      title="nav.otc"
      subtitle="catalog.otcSubtitle"
      breadcrumbs={[
        { label: 'nav.home', href: '/' },
        { label: 'nav.otc' },
      ]}
      baseFilters={{ isPrescriptionRequired: false }}
      alert={{
        variant: 'info',
        message: 'catalog.otcAlert',
      }}
    />
  );
}
