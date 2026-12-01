import { SearchPageContent } from '@/features/catalog/components/search-page-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('meta.search', undefined, { robots: { index: false, follow: true } });

export default function SearchPage() {
  return <SearchPageContent />;
}
