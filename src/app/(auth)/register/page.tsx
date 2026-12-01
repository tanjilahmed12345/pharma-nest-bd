import { RegisterForm } from '@/features/auth/components/register-form';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('meta.register');

export default function RegisterPage() {
  return <RegisterForm />;
}
