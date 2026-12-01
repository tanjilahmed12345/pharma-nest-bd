import { AccountAddressesContent } from '@/features/account/components/account-addresses-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('acctAddr.title');

export default function AddressesPage() {
  return <AccountAddressesContent />;
}
