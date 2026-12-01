import { beforeEach, describe, expect, it, vi } from 'vitest';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LanguageToggle } from '@/lib/i18n/language-toggle';
import { LocaleProvider } from '@/lib/i18n/locale-context';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useLanguageStore } from '@/store/language.store';
import { Money, Price } from '@/components/ui/price';

function Probe() {
  const { t, locale, n } = useTranslation();
  return (
    <p data-testid="probe">
      {locale}|{t('nav.home')}|{n(12)}
    </p>
  );
}

function clearLocaleCookie() {
  document.cookie = 'pn_locale=; Path=/; Max-Age=0';
}

beforeEach(() => {
  clearLocaleCookie();
  localStorage.clear();
  document.documentElement.lang = 'en';
  useLanguageStore.setState({ locale: null });
});

describe('locale from the server', () => {
  it('renders the server locale on first render, with no store state', () => {
    render(
      <LocaleProvider locale="bn">
        <Probe />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('probe').textContent).toBe('bn|হোম|১২');
  });

  it('defaults to English without a provider', () => {
    render(<Probe />);
    expect(screen.getByTestId('probe').textContent).toBe('en|Home|12');
  });

  it('formats money with Bangla digits in bn', () => {
    render(
      <LocaleProvider locale="bn">
        <Money amount={120} />
      </LocaleProvider>,
    );
    expect(screen.getByText('৳১২০.০০')).toBeTruthy();
  });
});

describe('forced locale (admin panel)', () => {
  it('Money with locale="en" keeps Western digits while the store is bn', () => {
    useLanguageStore.setState({ locale: 'bn' });
    render(
      <>
        <span data-testid="forced"><Money locale="en" amount={120} /></span>
        <span data-testid="followed"><Money amount={120} /></span>
      </>,
    );
    expect(screen.getByTestId('forced').textContent).toBe('৳120.00');
    expect(screen.getByTestId('followed').textContent).toBe('৳১২০.০০');
  });

  it('Price with locale="en" keeps Western digits in the amount, the original price and the percent', () => {
    useLanguageStore.setState({ locale: 'bn' });
    render(<Price locale="en" price={200} discountPrice={150} />);
    expect(document.body.textContent).toContain('৳150.00');
    expect(document.body.textContent).toContain('৳200.00');
    expect(document.body.textContent).toContain('-25%');
    expect(document.body.textContent).not.toMatch(/[০-৯]/);
  });
});

describe('language toggle', () => {
  it('writes the pn_locale cookie, the store and <html lang>', async () => {
    const user = userEvent.setup();
    render(
      <LocaleProvider locale="en">
        <LanguageToggle />
        <Probe />
      </LocaleProvider>,
    );
    await user.click(screen.getByRole('button', { name: /bangla/i }));
    expect(document.cookie).toContain('pn_locale=bn');
    expect(useLanguageStore.getState().locale).toBe('bn');
    expect(document.documentElement.lang).toBe('bn');
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('probe').textContent).toBe('bn|হোম|১২');

    await user.click(screen.getByRole('button', { name: 'ইংরেজিতে দেখুন' }));
    expect(document.cookie).toContain('pn_locale=en');
    expect(document.documentElement.lang).toBe('en');
  });
});

describe('initLocale', () => {
  it('adopts the cookie and sets <html lang>', () => {
    document.cookie = 'pn_locale=bn; Path=/';
    act(() => useLanguageStore.getState().initLocale());
    expect(useLanguageStore.getState().locale).toBe('bn');
    expect(document.documentElement.lang).toBe('bn');
  });

  it('migrates the legacy localStorage choice into the cookie once', () => {
    localStorage.setItem('pharma_locale', 'bn');
    act(() => useLanguageStore.getState().initLocale());
    expect(document.cookie).toContain('pn_locale=bn');
    expect(localStorage.getItem('pharma_locale')).toBeNull();
    expect(useLanguageStore.getState().locale).toBe('bn');
  });

  it('leaves the store alone when nothing is saved', () => {
    act(() => useLanguageStore.getState().initLocale());
    expect(useLanguageStore.getState().locale).toBeNull();
  });
});
