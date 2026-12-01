import { beforeEach, describe, expect, it, vi } from 'vitest';

const cookieValue = vi.hoisted(() => ({ current: undefined as string | undefined }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (name: string) => (name === 'pn_locale' && cookieValue.current ? { value: cookieValue.current } : undefined) }),
}));

import translations from '@/lib/i18n/translations';
import { MERCHANT_INFO } from '@/lib/constants';
import { SITE_DESCRIPTION, SITE_TAGLINE } from '@/lib/site';
import { FAQ_COUNT } from '@/features/info/components/faq-page-content';
import { LEGAL_SECTION_COUNT } from '@/features/info/components/legal-page-content';
import { getRequestLocale, pageMetadata } from '@/lib/i18n/server';
import { categoryText } from '@/lib/i18n/category-text';

const has = (key: string) => Object.prototype.hasOwnProperty.call(translations, key);

describe('keys built at runtime exist', () => {
  it('every FAQ question and answer', () => {
    for (let i = 1; i <= FAQ_COUNT; i++) {
      expect(has(`faqPage.q${i}`), `q${i}`).toBe(true);
      expect(has(`faqPage.a${i}`), `a${i}`).toBe(true);
    }
  });

  it('every privacy and terms section', () => {
    for (const kind of ['privacy', 'terms']) {
      for (let i = 1; i <= LEGAL_SECTION_COUNT; i++) {
        expect(has(`${kind}.s${i}Title`), `${kind} ${i} title`).toBe(true);
        expect(has(`${kind}.s${i}Body`), `${kind} ${i} body`).toBe(true);
      }
    }
  });

  it('every wallet payment step', () => {
    for (const info of Object.values(MERCHANT_INFO)) {
      expect(info.instructionKeys.length).toBeGreaterThan(0);
      for (const key of info.instructionKeys) expect(has(key), key).toBe(true);
      expect(info.instructions.join(' ')).toContain(info.merchantNumber);
    }
  });
});

describe('site metadata strings stay in step with the English constants', () => {
  it('tagline and description', () => {
    expect(translations['meta.tagline'].en).toBe(SITE_TAGLINE);
    expect(translations['meta.siteDescription'].en).toBe(SITE_DESCRIPTION);
  });
});

describe('page metadata follows the pn_locale cookie', () => {
  beforeEach(() => {
    cookieValue.current = undefined;
  });

  it('defaults to English without a cookie, and for a tampered value', async () => {
    expect(await getRequestLocale()).toBe('en');
    cookieValue.current = 'fr';
    expect(await getRequestLocale()).toBe('en');
    expect((await pageMetadata('nav.aboutUs', 'meta.aboutDesc')).title).toBe('About Us');
  });

  it('returns Bangla title and description for bn, and passes extra fields through', async () => {
    cookieValue.current = 'bn';
    const meta = await pageMetadata('nav.aboutUs', 'meta.aboutDesc', { robots: { index: false } });
    expect(meta.title).toBe('আমাদের সম্পর্কে');
    expect(meta.description).toMatch(/[ঀ-৿]/);
    expect(meta.robots).toEqual({ index: false });
  });
});

describe('categoryText outside React (used by category generateMetadata)', () => {
  it('translates seeded slugs and keeps unknown ones', () => {
    expect(categoryText({ slug: 'baby-care', name: 'Baby Care' }, 'name', 'bn')).toBe('শিশুর যত্ন');
    expect(categoryText({ slug: 'custom', name: 'Custom' }, 'name', 'bn')).toBe('Custom');
  });
});
