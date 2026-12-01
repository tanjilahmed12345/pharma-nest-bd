import { LoginForm } from '@/features/auth/components/login-form';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.login');

export default function LoginPage() {
  return <LoginForm />;
}
