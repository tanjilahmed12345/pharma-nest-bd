'use client';

import { useState } from 'react';
import { useCurrentUser } from '@/hooks';
import { AdminSidebar } from '@/components/admin/admin-sidebar';
import { AdminMobileNav } from '@/components/admin/admin-mobile-nav';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton, SkeletonGroup } from '@/components/ui/loading-skeleton';
import { Lock, ShieldAlert, Menu } from 'lucide-react';
import Link from 'next/link';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isAdmin, isLoading } = useCurrentUser();
  const [mobileNav, setMobileNav] = useState(false);

  if (isLoading) {
    return (
      <SkeletonGroup label="Loading admin panel" className="flex min-h-screen">
        <Skeleton className="w-60 hidden lg:block rounded-none" />
        <div className="flex-1 min-w-0 p-4 lg:p-6"><Skeleton className="h-16 mb-4 rounded-xl" /><Skeleton className="h-96 rounded-xl" /></div>
      </SkeletonGroup>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md text-center" padding="lg">
          <Lock className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <h2 className="text-xl font-bold mb-2">Login Required</h2>
          <p className="text-sm text-muted-foreground mb-4">Please sign in to access the admin panel.</p>
          <Link href="/login"><Button fullWidth>Sign In</Button></Link>
        </Card>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md text-center" padding="lg">
          <ShieldAlert className="h-10 w-10 text-danger mx-auto mb-3" />
          <h2 className="text-xl font-bold mb-2">Access Denied</h2>
          <p className="text-sm text-muted-foreground mb-4">You do not have permission to access the admin panel.</p>
          <Link href="/"><Button fullWidth variant="outline">Back to Store</Button></Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar />

      <AdminMobileNav isOpen={mobileNav} onClose={() => setMobileNav(false)} />

      <div className="min-w-0 lg:pl-60">
        {/* Mobile topbar */}
        <div className="lg:hidden sticky top-0 z-30 h-14 bg-header-bg border-b border-border flex items-center px-4">
          <button
            type="button"
            onClick={() => setMobileNav(true)}
            aria-label="Open admin menu"
            aria-haspopup="dialog"
            aria-expanded={mobileNav}
            aria-controls="admin-mobile-nav"
            className="-ml-2 inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="ml-3 font-semibold text-sm">Admin Panel</span>
        </div>

        <main id="admin-main" tabIndex={-1} className="min-w-0 p-4 focus:outline-none lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
