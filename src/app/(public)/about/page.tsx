import { AboutPageContent } from '@/features/info/components/about-page-content';
import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.aboutUs', 'meta.aboutDesc');

export default function AboutPage() {
  return <AboutPageContent />;
}
