import { FilteredCatalogContent } from '@/features/catalog/components/filtered-catalog-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.otc', 'meta.otcDesc');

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
