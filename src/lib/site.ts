/** Site-wide constants used by metadata, sitemap, robots and the OG image. */
export const SITE_NAME = 'PharmaNest BD';
export const SITE_TAGLINE = 'Your Trusted Online Pharmacy';
const DEFAULT_SITE_URL = 'https://pharma-nest-bd.vercel.app';
/** Override with NEXT_PUBLIC_SITE_URL for a custom domain; falls back to Vercel's production host. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : DEFAULT_SITE_URL)
).replace(/\/+$/, '');
export const SITE_DESCRIPTION =
  'Order genuine medicines online in Bangladesh. Fast delivery, verified pharmacist, secure payment with bKash, Nagad, Rocket or cash on delivery.';

/** Placeholder until the real DGDA licence number is supplied by the owner. */
export const DGDA_LICENCE_PLACEHOLDER = 'DGDA Licence No: pending';

export const PAYMENT_METHODS = ['bKash', 'Nagad', 'Rocket', 'COD'] as const;
