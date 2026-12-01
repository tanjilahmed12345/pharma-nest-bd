import { UploadPrescriptionContent } from '@/features/prescription/components/upload-prescription-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.uploadRx');

export default function UploadPrescriptionPage() {
  return <UploadPrescriptionContent />;
}
