'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema, RegisterFormData } from '@/lib/validators';
import { authService } from '@/services/auth';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { UserPlus } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useValidationMessage } from '@/lib/i18n/validation';
import { useErrorMessage } from '@/lib/i18n/errors';
import { richText } from '@/lib/i18n/rich';

export function RegisterForm() {
  const router = useRouter();
  const { t } = useTranslation();
  const tv = useValidationMessage();
  const te = useErrorMessage();
  const [error, setError] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormData) => {
    if (!agreed) { setError(t('auth.agreeRequired')); return; }
    setIsSubmitting(true);
    setError('');
    try {
      await authService.register(data);
      router.push('/account');
    } catch (err: unknown) {
      setError(te(err, 'error.registerFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="text-center mb-6">
        <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
          <UserPlus className="h-6 w-6 text-primary" />
        </div>
        <h1 className="text-2xl font-bold">{t('auth.createAccount')}</h1>
        <p className="text-sm text-muted-foreground mt-1">{t('auth.createAccountDesc')}</p>
      </div>

      <Card padding="lg">
        {error && <Alert variant="danger" className="mb-4">{error}</Alert>}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label={t('auth.fullName')} placeholder={t('auth.fullNamePlaceholder')} error={tv(errors.name?.message)} {...register('name')} />
          <Input label={t('auth.email')} type="email" placeholder="you@example.com" error={tv(errors.email?.message)} {...register('email')} />
          <Input label={t('auth.phone')} placeholder="01XXXXXXXXX" error={tv(errors.phone?.message)} {...register('phone')} />
          <Input label={t('auth.password')} type="password" placeholder={t('auth.passwordHint')} error={tv(errors.password?.message)} {...register('password')} />
          <Input label={t('auth.confirmPassword')} type="password" placeholder={t('auth.confirmPlaceholder')} error={tv(errors.confirmPassword?.message)} {...register('confirmPassword')} />

          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20 cursor-pointer"
            />
            <span className="text-sm text-foreground">
              {richText(t('auth.agreeFull'), {
                terms: <Link href="/terms" target="_blank" className="text-primary hover:underline">{t('nav.terms')}</Link>,
                privacy: <Link href="/privacy" target="_blank" className="text-primary hover:underline">{t('nav.privacy')}</Link>,
              })}
            </span>
          </label>

          <Button type="submit" fullWidth isLoading={isSubmitting} size="lg">
            {t('auth.createAccount')}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          {t('auth.hasAccount')}{' '}
          <Link href="/login" className="text-primary font-medium hover:underline">{t('auth.signIn')}</Link>
        </p>
      </Card>
    </div>
  );
}
