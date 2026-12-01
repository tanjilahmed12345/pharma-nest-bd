import { renderBrandImage } from '@/lib/og-image';

export const alt = 'PharmaNest BD - Your Trusted Online Pharmacy';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return renderBrandImage();
}
