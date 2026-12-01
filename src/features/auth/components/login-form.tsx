'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, LoginFormData } from '@/lib/validators';
import { authService } from '@/services/auth';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { ShieldCheck, LogIn } from 'lucide-react';
import { safeNextPath } from '@/lib/safe-redirect';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useValidationMessage } from '@/lib/i18n/validation';
import { useErrorMessage } from '@/lib/i18n/errors';

interface DemoLoginAccount {
  label: string;
  email: string;
  password: string;
}

// Demo quick-login is opt-in: it exists only when NEXT_PUBLIC_DEMO_ACCOUNTS (a JSON
// array of {label,email,password}) was set at build time. Nothing is hard-coded
// here, so a default build contains no demo credentials. The accounts must have
// been created with the env-gated demo seed (SEED_DEMO=true, see
// src/features/auth/demo-accounts.ts and .env.example). Never list an admin here.
function readDemoAccounts(): DemoLoginAccount[] {
  const raw = process.env.NEXT_PUBLIC_DEMO_ACCOUNTS;
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (a): a is DemoLoginAccount =>
        !!a && typeof a.label === 'string' && typeof a.email === 'string' && typeof a.password === 'string',
    );
  } catch {
    return [];
  }
}

const demoAccounts = readDemoAccounts();

export function LoginForm() {
  const router = useRouter();
  const { t } = useTranslation();
  const tv = useValidationMessage();
  const te = useErrorMessage();
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsSubmitting(true);
    setError('');
    try {
      const session = await authService.login(data);
      const fallback = session.role === 'admin' ? '/admin/dashboard' : '/account';
      const next = new URLSearchParams(window.location.search).get('next');
      router.push(safeNextPath(next, fallback));
    } catch (err: unknown) {
      setError(te(err, 'error.loginFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillDemo = (email: string, password: string) => {
    setValue('email', email);
    setValue('password', password);
  };

  return (
    <div className="w-full max-w-md">
      <div className="text-center mb-6">
        <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
          <LogIn className="h-6 w-6 text-primary" />
        </div>
        <h1 className="text-2xl font-bold">{t('auth.welcomeBack')}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t('auth.signInDesc')}</p>
      </div>

      <Card padding="lg">
        {error && (
          <Alert variant="danger" className="mb-4">{error}</Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label={t('auth.email')}
            type="email"
            placeholder="you@example.com"
            error={tv(errors.email?.message)}
            {...register('email')}
          />
          <Input
            label={t('auth.password')}
            type="password"
            placeholder={t('auth.passwordPlaceholder')}
            error={tv(errors.password?.message)}
            {...register('password')}
          />
          <Button type="submit" fullWidth isLoading={isSubmitting} size="lg">
            {t('auth.signIn')}
          </Button>
        </form>

        <div className="mt-4 text-center text-sm">
          <Link href="/forgot-password" className="text-primary hover:underline">{t('auth.forgotPassword')}</Link>
        </div>

        <div className="mt-4 text-center text-sm text-muted-foreground">
          {t('auth.noAccount')}{' '}
          <Link href="/register" className="text-primary font-medium hover:underline">{t('auth.createAccount')}</Link>
        </div>
      </Card>

      {/* Demo accounts: only when the demo flag was set at build time */}
      {demoAccounts.length > 0 && (
        <Card padding="md" className="mt-4">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t('auth.demoAccounts')}</span>
          </div>
          <div className="space-y-2">
            {demoAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc.email, acc.password)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs bg-muted hover:bg-muted/80 rounded-lg transition-colors text-left"
              >
                <span className="font-medium">{acc.label}</span>
                <span className="text-muted-foreground font-mono">{acc.email}</span>
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
