'use client';

import { useRouter } from 'next/navigation';
import { useLanguageStore } from '@/store/language.store';
import { cn } from '@/lib/utils';
import { useLocale } from './locale-context';

export function LanguageToggle() {
  const locale = useLocale();
  const setLocale = useLanguageStore((s) => s.setLocale);
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        setLocale(locale === 'en' ? 'bn' : 'en');
        // Re-render server components with the new cookie so the server-provided locale
        // (LocaleProvider, <html lang>) matches what the visitor chose.
        router.refresh();
      }}
      className="h-8 px-2 rounded-lg hover:bg-muted transition-colors flex items-center gap-1 text-xs font-semibold"
      // The label is written in the language the button switches TO, so it reads naturally there.
      aria-label={locale === 'en' ? 'Switch to Bangla' : 'ইংরেজিতে দেখুন'}
    >
      <span lang="en" className={cn('transition-opacity', locale === 'en' ? 'opacity-100' : 'opacity-40')}>EN</span>
      <span className="text-muted-foreground" aria-hidden="true">/</span>
      <span lang="bn" className={cn('transition-opacity', locale === 'bn' ? 'opacity-100' : 'opacity-40')}>বাং</span>
    </button>
  );
}
