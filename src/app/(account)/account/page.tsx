import { AccountDashboardContent } from '@/features/account/components/account-dashboard-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.account');

export default function AccountPage() {
  return <AccountDashboardContent />;
}
