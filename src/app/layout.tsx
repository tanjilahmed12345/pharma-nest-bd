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
import { getRequestLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n/translations';
import { SITE_NAME, SITE_URL } from '@/lib/site';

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

/** Site title/description in the visitor's language (pn_locale cookie). The brand stays Latin. */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const tagline = t('meta.tagline', locale);
  const description = t('meta.siteDescription', locale);
  const defaultTitle = `${SITE_NAME} - ${tagline}`;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: defaultTitle,
      template: `%s | ${SITE_NAME}`,
    },
    description,
    applicationName: SITE_NAME,
    keywords: t('meta.keywords', locale).split(', '),
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: locale === 'bn' ? 'bn_BD' : 'en_BD',
      title: defaultTitle,
      description,
    },
    twitter: {
      card: 'summary_large_image',
      title: defaultTitle,
      description,
    },
  };
}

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
