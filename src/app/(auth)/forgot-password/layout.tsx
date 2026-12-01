import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('meta.forgotPassword', undefined, { robots: { index: false, follow: false } });

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
