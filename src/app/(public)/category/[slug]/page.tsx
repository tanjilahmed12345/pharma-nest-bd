import type { Metadata } from 'next';
import { CategoryPageContent } from '@/features/catalog/components/category-page-content';
import { categoryText } from '@/lib/i18n/category-text';
import { getRequestLocale } from '@/lib/i18n/server';
import { interpolate } from '@/lib/i18n/format';
import { t } from '@/lib/i18n/translations';
import { titleFromSlug } from '@/lib/utils';

type Props = { params: Promise<{ slug: string }> };

// The catalog is client-side until Phase 2, so the title is derived from the slug.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getRequestLocale();
  const fallback = titleFromSlug(slug);
  // Seeded categories have a translated name; others keep the slug-derived one.
  const name = categoryText({ slug, name: fallback }, 'name', locale);
  if (locale === 'bn' && name !== fallback) return { title: name };
  return { title: interpolate(t('meta.categoryTitle', locale), { name }) };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  return <CategoryPageContent slug={slug} />;
}
