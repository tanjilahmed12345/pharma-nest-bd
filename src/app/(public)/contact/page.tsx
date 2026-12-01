import { ContactPageContent } from '@/features/info/components/contact-page-content';
import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.contactUs', 'meta.contactDesc');

export default function ContactPage() {
  return <ContactPageContent />;
}
