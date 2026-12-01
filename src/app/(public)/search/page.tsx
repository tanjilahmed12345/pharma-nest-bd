import { SearchPageContent } from '@/features/catalog/components/search-page-content';

export const metadata = {
  title: 'Search Medicines',
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return <SearchPageContent />;
}
