'use client';

import { Logo } from '@/components/common/logo';
import { useTranslation } from '@/lib/i18n/use-translation';
import Link from 'next/link';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t, n } = useTranslation();
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="h-14 flex items-center px-4 border-b border-border bg-header-bg">
        <Logo />
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        {children}
      </main>
      <footer className="py-4 text-center text-xs text-muted-foreground border-t border-border">
        <p>&copy; {n(new Date().getFullYear())} PharmaNest BD. <Link href="/" className="text-primary hover:underline">{t('common.backToStore')}</Link></p>
      </footer>
    </div>
  );
}
