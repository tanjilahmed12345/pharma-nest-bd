import { beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LanguageToggle } from '@/lib/i18n/language-toggle';
import { LocaleProvider } from '@/lib/i18n/locale-context';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useLanguageStore } from '@/store/language.store';
import { Money } from '@/components/ui/price';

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
