import { AccountProfileContent } from '@/features/account/components/account-profile-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('meta.profile');

export default function ProfilePage() {
  return <AccountProfileContent />;
}
