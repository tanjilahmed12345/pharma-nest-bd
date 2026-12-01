import { LegalPageContent } from '@/features/info/components/legal-page-content';
import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.privacy');

export default function PrivacyPage() {
  return <LegalPageContent kind="privacy" />;
}
