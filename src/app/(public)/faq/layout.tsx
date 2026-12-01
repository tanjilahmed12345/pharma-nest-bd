import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.faq', 'meta.faqDesc');

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return children;
}
