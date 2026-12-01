import { describe, expect, it } from 'vitest';
import { titleFromSlug } from '@/lib/utils';

describe('titleFromSlug', () => {
  it('title-cases hyphenated slugs', () => {
    expect(titleFromSlug('napa-extend-665mg')).toBe('Napa Extend 665mg');
    expect(titleFromSlug('pain-relief')).toBe('Pain Relief');
  });

  it('decodes percent-escapes and tolerates malformed ones', () => {
    expect(titleFromSlug('vitamin%20c')).toBe('Vitamin C');
    expect(titleFromSlug('100%-pure')).toBe('100% Pure');
  });

  it('returns an empty string for an empty slug', () => {
    expect(titleFromSlug('')).toBe('');
  });
});
