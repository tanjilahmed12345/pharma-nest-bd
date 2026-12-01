import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import { Geist, Geist_Mono, Hind_Siliguri } from 'next/font/google';
import './globals.css';
import './bn.css';
import { SeedInitializer } from '@/components/common/SeedInitializer';
import { DevTools } from '@/components/common/dev-tools';
import { ToastContainer } from '@/components/ui/toast';
import { LOCALE_COOKIE, parseLocale } from '@/lib/i18n/locale';
import { LocaleProvider } from '@/lib/i18n/locale-context';
import { themeInitScript } from '@/lib/theme';
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from '@/lib/site';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

// Bangla face for html[lang=bn] (see bn.css). The bengali subset is what carries the
// glyphs and conjuncts; latin keeps brand names and strengths in the same face.
const hindSiliguri = Hind_Siliguri({
  variable: '--font-bn',
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} - ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ['pharmacy', 'medicine', 'Bangladesh', 'online pharmacy', 'health', 'bKash', 'cash on delivery'],
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_BD',
    title: `${SITE_NAME} - ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} - ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0d6b64' },
    { media: '(prefers-color-scheme: dark)', color: '#071211' },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Reading the cookie makes every route render per request (no static prerender),
  // which is what lets <html lang> and the first paint match the visitor's language.
  const locale = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);

  return (
    // suppressHydrationWarning: the inline script below sets the `dark` class and
    // color-scheme on <html> before React hydrates.
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} ${hindSiliguri.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* No-flash theme: runs before first paint (CSP allows inline scripts). */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <LocaleProvider locale={locale}>
          <SeedInitializer />
          {children}
          <ToastContainer />
          <DevTools />
        </LocaleProvider>
      </body>
    </html>
  );
}
