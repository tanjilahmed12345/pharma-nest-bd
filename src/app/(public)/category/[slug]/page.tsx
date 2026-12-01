import type { Metadata } from 'next';
import { CategoryPageContent } from '@/features/catalog/components/category-page-content';
import { titleFromSlug } from '@/lib/utils';

type Props = { params: Promise<{ slug: string }> };

// The catalog is client-side until Phase 2, so the title is derived from the slug.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `${titleFromSlug(slug)} Medicines` };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  return <CategoryPageContent slug={slug} />;
}
