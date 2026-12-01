import { LegalPageContent } from '@/features/info/components/legal-page-content';
import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.terms');

export default function TermsPage() {
  return <LegalPageContent kind="terms" />;
}
