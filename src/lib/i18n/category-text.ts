import { t, type Locale, type TranslationKey } from './translations';

const CATEGORY_SLUG_KEYS: Readonly<Record<string, string>> = {
  'otc-medicines': 'otcMedicines',
  'prescription-medicines': 'prescriptionMedicines',
  'vitamins-supplements': 'vitaminsSupplements',
  'baby-care': 'babyCare',
  'personal-care': 'personalCare',
  'diabetes-care': 'diabetesCare',
  'healthcare-devices': 'healthcareDevices',
  'sexual-wellness': 'sexualWellness',
  'ayurvedic-herbal': 'ayurvedicHerbal',
  'first-aid': 'firstAid',
};

/**
 * Category name/description in `locale`. Seeded categories are translated by slug; a
 * category an admin adds later (no key) keeps the name it was created with.
 * Plain module (no 'use client') so server code such as generateMetadata can use it too.
 */
export function categoryText(
  category: { slug: string; name: string; description?: string },
  field: 'name' | 'description',
  locale: Locale,
): string {
  const id = Object.prototype.hasOwnProperty.call(CATEGORY_SLUG_KEYS, category.slug) ? CATEGORY_SLUG_KEYS[category.slug] : undefined;
  const key = id ? (`${field === 'name' ? 'category' : 'categoryDesc'}.${id}` as TranslationKey) : undefined;
  const original = field === 'name' ? category.name : (category.description ?? '');
  return key ? t(key, locale) : original;
}
