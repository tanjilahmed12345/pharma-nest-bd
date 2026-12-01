'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/hooks';
import { useLoad } from '@/hooks/use-load';
import { userService } from '@/services/user';
import { authService } from '@/services/auth';
import { useAuthStore } from '@/store/auth.store';
import { useTranslation } from '@/lib/i18n/use-translation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton, SkeletonGroup } from '@/components/ui/loading-skeleton';
import { User, LogOut, Save } from 'lucide-react';

export function AccountProfileContent() {
  const { session, userId } = useCurrentUser();
  const setSession = useAuthStore((s) => s.setSession);
  const router = useRouter();
  const { t } = useTranslation();

  const loader = useCallback(() => userService.getUserById(userId!), [userId]);
  const { data: user, isLoading, error, reload } = useLoad(loader, !!userId);

  // Edits are kept apart from the loaded user so a reload does not wipe typing in progress.
  const [edits, setEdits] = useState<{ name?: string; phone?: string }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<'idle' | 'saved' | 'failed'>('idle');

  const name = edits.name ?? user?.name ?? '';
  const phone = edits.phone ?? user?.phone ?? '';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setIsSaving(true);
    setStatus('idle');
    try {
      const updated = await userService.updateUser(userId, { name, phone });
      if (session) setSession({ ...session, name: updated.name });
      setStatus('saved');
    } catch {
      setStatus('failed');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    router.push('/');
  };

  if (isLoading) {
    return (
      <SkeletonGroup label={t('common.loading')} className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-60 rounded-xl" />
      </SkeletonGroup>
    );
  }

  if (error || !user) {
    return (
      <ErrorState
        title={t('acctProfile.loadError')}
        description={t('orderList.loadErrorDesc')}
        retryLabel={t('common.retry')}
        onRetry={reload}
      />
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('acctProfile.title')}</h1>

      <Card padding="lg">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10" aria-hidden="true">
            <User className="h-7 w-7 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>

        {status === 'saved' && <Alert variant="success" className="mb-4">{t('acctProfile.saved')}</Alert>}
        {status === 'failed' && <Alert variant="danger" className="mb-4">{t('acctProfile.saveFailed')}</Alert>}

        <form onSubmit={handleSave} className="space-y-4">
          <Input label={t('acctProfile.name')} value={name} onChange={(e) => setEdits((s) => ({ ...s, name: e.target.value }))} />
          <Input label={t('acctProfile.email')} value={user.email} disabled hint={t('acctProfile.emailHint')} />
          <Input
            label={t('acctProfile.phone')}
            value={phone}
            onChange={(e) => setEdits((s) => ({ ...s, phone: e.target.value }))}
            placeholder="01XXXXXXXXX"
          />

          <Button type="submit" isLoading={isSaving}>
            <Save className="h-4 w-4" aria-hidden="true" /> {t('acctProfile.save')}
          </Button>
        </form>
      </Card>

      <Card padding="lg">
        <h2 className="mb-2 text-base font-semibold">{t('acctProfile.actions')}</h2>
        <Button variant="danger" onClick={handleLogout}>
          <LogOut className="h-4 w-4" aria-hidden="true" /> {t('nav.logout')}
        </Button>
      </Card>
    </div>
  );
}
