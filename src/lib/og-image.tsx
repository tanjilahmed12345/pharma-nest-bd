import { ImageResponse } from 'next/og';
import { SITE_NAME, SITE_TAGLINE } from '@/lib/site';

export const OG_SIZE = { width: 1200, height: 630 };

/** Brand card used for both opengraph-image and twitter-image. Uses only system fonts (CSP/offline safe). */
export function renderBrandImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 96px',
          background: 'linear-gradient(135deg, #0a524d 0%, #0d6b64 55%, #0c6a82 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <svg width="132" height="132" viewBox="0 0 40 40">
            <rect width="40" height="40" rx="10" fill="#ffffff" fillOpacity="0.14" />
            <rect x="17" y="10" width="6" height="22" rx="2" fill="#ffffff" />
            <rect x="9" y="18" width="22" height="6" rx="2" fill="#ffffff" />
            <path d="M26 4c6 0 10 3.4 10 9.2-6.2 0-10-3.4-10-9.2Z" fill="#5eead4" />
          </svg>
          <div style={{ display: 'flex', alignItems: 'baseline', marginLeft: 36, fontSize: 96, fontWeight: 800 }}>
            <span>Pharma</span>
            <span style={{ color: '#5eead4' }}>Nest</span>
            <span style={{ fontSize: 40, marginLeft: 16, opacity: 0.85 }}>BD</span>
          </div>
        </div>
        <div style={{ display: 'flex', marginTop: 40, fontSize: 44, opacity: 0.95 }}>{SITE_TAGLINE}</div>
        <div style={{ display: 'flex', marginTop: 28, fontSize: 28, opacity: 0.8 }}>
          Genuine medicines. Pharmacist verified. bKash, Nagad, Rocket and COD.
        </div>
        <div style={{ display: 'flex', position: 'absolute', right: 96, bottom: 56, fontSize: 24, opacity: 0.7 }}>
          {SITE_NAME}
        </div>
      </div>
    ),
    { ...OG_SIZE }
  );
}
