'use client';

import Link from 'next/link';
import { Search, ShoppingCart, User, Menu, Bell } from 'lucide-react';
import { Logo } from '@/components/common/logo';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { SearchCombobox } from '@/components/layout/search-combobox';
import { rememberSearchOpener } from '@/components/layout/search-opener';
import { LanguageToggle } from '@/lib/i18n/language-toggle';
import { interpolate } from '@/lib/i18n/format';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useCartStore } from '@/store/cart.store';
import { useUIStore } from '@/store/ui.store';
import { useNotificationStore } from '@/store/notification.store';
import { useCurrentUser } from '@/hooks';

const ICON_BUTTON =
  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg hover:bg-muted transition-colors';

export function SiteHeader() {
  const itemCount = useCartStore((s) => s.getItemCount)();
  const toggleMobileMenu = useUIStore((s) => s.setMobileMenu);
  const setSearch = useUIStore((s) => s.setSearch);
  const setCartDrawer = useUIStore((s) => s.setCartDrawer);
  const unreadCount = useNotificationStore((s) => s.unreadCount)();
  const setNotificationDrawer = useNotificationStore((s) => s.setDrawerOpen);
  const { isAuthenticated, isAdmin, userName } = useCurrentUser();
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-40 bg-header-bg border-b border-border shadow-sm">
      <div className="container-custom">
        {/* Main header row */}
        <div className="flex items-center justify-between h-14 md:h-16 gap-1 md:gap-4">
          {/* Mobile menu */}
          <button
            className={`md:hidden -ml-2 ${ICON_BUTTON}`}
            onClick={() => toggleMobileMenu(true)}
            aria-label={t('header.openMenu')}
          >
            <Menu className="h-5 w-5" />
          </button>

          <Logo />

          {/* Desktop search: a real combobox, not a fake button */}
          <div className="hidden md:block flex-1 max-w-2xl mx-2 lg:mx-8">
            <SearchCombobox variant="header" />
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-0.5">
            {/* Mobile search opens the full-width sheet */}
            <button
              className={`md:hidden ${ICON_BUTTON}`}
              onClick={(event) => {
                rememberSearchOpener(event.currentTarget);
                setSearch(true);
              }}
              aria-label={t('header.search')}
              aria-haspopup="dialog"
            >
              <Search className="h-5 w-5" />
            </button>

            {/* Language, theme, notifications and the account link move into the menu drawer on phones */}
            <div className="max-sm:hidden">
              <LanguageToggle />
            </div>

            {/* Notifications (on small screens these live in the menu drawer) */}
            <button
              className={`relative max-sm:hidden ${ICON_BUTTON}`}
              onClick={() => setNotificationDrawer(true)}
              aria-label={
                unreadCount > 0
                  ? interpolate(t('header.unreadCount'), { count: unreadCount })
                  : t('header.notifications')
              }
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 right-0 h-4 min-w-4 px-0.5 flex items-center justify-center text-[9px] font-bold bg-secondary text-secondary-foreground rounded-full"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <div className="max-sm:hidden">
              <ThemeToggle />
            </div>

            {/* Account */}
            {isAuthenticated ? (
              <Link
                href={isAdmin ? '/admin/dashboard' : '/account'}
                className="max-sm:hidden flex items-center gap-1.5 h-8 pl-1 pr-1 sm:pr-2.5 bg-primary/10 hover:bg-primary/15 rounded-full transition-colors"
                aria-label={t('header.account')}
              >
                <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center">
                  <span className="text-[11px] font-bold text-primary-foreground">
                    {(userName || 'U').charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="hidden sm:block text-xs font-medium text-primary max-w-[80px] truncate">
                  {userName?.split(' ')[0] || t('header.account')}
                </span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="max-sm:hidden flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-primary bg-primary/10 hover:bg-primary/15 rounded-full transition-colors"
                aria-label={t('nav.login')}
              >
                <User className="h-4 w-4" />
                <span className="hidden sm:block">{t('nav.login')}</span>
              </Link>
            )}

            {/* Cart */}
            <button
              className={`relative ${ICON_BUTTON}`}
              onClick={() => setCartDrawer(true)}
              aria-label={
                itemCount > 0 ? interpolate(t('header.cartCount'), { count: itemCount }) : t('header.cart')
              }
            >
              <ShoppingCart className="h-5 w-5" />
              {itemCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 right-0 h-4.5 min-w-4.5 px-1 flex items-center justify-center text-[10px] font-bold bg-danger text-danger-foreground rounded-full"
                >
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Desktop navigation */}
        <nav
          aria-label={t('header.mainNav')}
          className="hidden md:flex items-center gap-6 h-10 text-sm font-medium border-t border-border -mb-px"
        >
          {[
            { href: '/shop', label: t('nav.shop') },
            { href: '/otc', label: t('nav.otc') },
            { href: '/rx', label: t('nav.prescription') },
            { href: '/offers', label: t('nav.offers') },
            { href: '/upload-prescription', label: t('nav.uploadRx') },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:text-primary transition-colors whitespace-nowrap"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
