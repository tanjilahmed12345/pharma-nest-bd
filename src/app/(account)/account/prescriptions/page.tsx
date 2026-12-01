import { AccountPrescriptionsContent } from '@/features/account/components/account-prescriptions-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('prescription.myPrescriptions');

export default function PrescriptionsPage() {
  return <AccountPrescriptionsContent />;
}
