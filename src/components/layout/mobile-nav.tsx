'use client';

import Link from 'next/link';
import { Drawer } from '@/components/ui/drawer';
import { Logo } from '@/components/common/logo';
import { useUIStore } from '@/store/ui.store';
import { useCurrentUser } from '@/hooks';
import { authService } from '@/services/auth';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/lib/i18n/use-translation';
import { interpolate } from '@/lib/i18n/format';
import { STORE_CONTACT } from '@/lib/constants/storefront';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { LanguageToggle } from '@/lib/i18n/language-toggle';
import { useNotificationStore } from '@/store/notification.store';
import {
  Bell, Home, ShoppingBag, Pill, FileText, Upload, Tag, User, LogIn, LogOut,
  LayoutDashboard, Package, MapPin, Heart, Settings, Phone, Mail,
} from 'lucide-react';

export function MobileNav() {
  const isOpen = useUIStore((s) => s.isMobileMenuOpen);
  const setOpen = useUIStore((s) => s.setMobileMenu);
  const { isAuthenticated, isAdmin } = useCurrentUser();
  const router = useRouter();
  const { t } = useTranslation();
  const unreadCount = useNotificationStore((s) => s.unreadCount)();
  const setNotificationDrawer = useNotificationStore((s) => s.setDrawerOpen);

  const publicLinks = [
    { href: '/', label: t('nav.home'), icon: Home },
    { href: '/shop', label: t('nav.shop'), icon: ShoppingBag },
    { href: '/otc', label: t('nav.otc'), icon: Pill },
    { href: '/rx', label: t('nav.prescriptionMedicines'), icon: FileText },
    { href: '/upload-prescription', label: t('nav.uploadRx'), icon: Upload },
    { href: '/offers', label: t('nav.offers'), icon: Tag },
  ];

  const accountLinks = [
    { href: '/account', label: t('account.dashboard'), icon: User },
    { href: '/account/orders', label: t('account.myOrders'), icon: Package },
    { href: '/account/prescriptions', label: t('account.prescriptions'), icon: FileText },
    { href: '/account/addresses', label: t('account.addresses'), icon: MapPin },
    { href: '/account/wishlist', label: t('account.wishlist'), icon: Heart },
    { href: '/account/profile', label: t('account.profile'), icon: Settings },
  ];

  const handleLogout = async () => {
    setOpen(false);
    await authService.logout();
    router.push('/');
  };

  return (
    <Drawer isOpen={isOpen} onClose={() => setOpen(false)} side="left" title="">
      <div className="p-4 flex flex-col h-full">
        <Logo size="lg" className="mb-6" />

        {/* Main navigation */}
        <nav className="space-y-1">
          {publicLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              <link.icon className="h-4.5 w-4.5 text-muted-foreground" />
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="my-4 border-t border-border" />

        {isAuthenticated ? (
          <>
            <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Account</p>
            <nav className="space-y-1">
              {accountLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors"
                >
                  <link.icon className="h-4.5 w-4.5 text-muted-foreground" />
                  {link.label}
                </Link>
              ))}
              {isAdmin && (
                <Link
                  href="/admin/dashboard"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-primary hover:bg-primary/5 transition-colors"
                >
                  <LayoutDashboard className="h-4.5 w-4.5" />
                  {t('nav.adminPanel')}
                </Link>
              )}
            </nav>

            <div className="my-4 border-t border-border" />

            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-danger hover:bg-danger/5 transition-colors w-full"
            >
              <LogOut className="h-4.5 w-4.5" />
              {t('nav.logout')}
            </button>
          </>
        ) : (
          <div className="space-y-2">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-primary hover:bg-primary/5 transition-colors"
            >
              <LogIn className="h-4.5 w-4.5" />
              {t('nav.login')}
            </Link>
            <Link
              href="/register"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              <User className="h-4.5 w-4.5 text-muted-foreground" />
              {t('nav.register')}
            </Link>
          </div>
        )}

        {/* Contact info at bottom */}
        <div className="mt-auto pt-4 border-t border-border space-y-2">
          {/* The header hides these two on small screens to keep room for search and cart */}
          <div className="flex items-center justify-between px-3 sm:hidden">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setNotificationDrawer(true);
              }}
              className="flex items-center gap-2.5 h-10 text-sm font-medium text-foreground"
            >
              <Bell className="h-4.5 w-4.5 text-muted-foreground" />
              {unreadCount > 0
                ? interpolate(t('header.unreadCount'), { count: unreadCount })
                : t('header.notifications')}
            </button>
            <div className="flex items-center gap-1">
              <LanguageToggle />
              <ThemeToggle />
            </div>
          </div>
          <a href={`tel:${STORE_CONTACT.phone}`} className="flex items-center gap-2.5 px-3 py-1.5 text-xs text-muted-foreground">
            <Phone className="h-3.5 w-3.5" /> {STORE_CONTACT.phoneDisplay}
          </a>
          <a href="mailto:care@pharmanestbd.com" className="flex items-center gap-2.5 px-3 py-1.5 text-xs text-muted-foreground">
            <Mail className="h-3.5 w-3.5" /> care@pharmanestbd.com
          </a>
        </div>
      </div>
    </Drawer>
  );
}
