import type { Metadata } from 'next';
import { ProductDetailsContent } from '@/features/catalog/components/product-details-content';
import { titleFromSlug } from '@/lib/utils';

type Props = { params: Promise<{ slug: string }> };

// The catalog is client-side until Phase 2, so the title is derived from the slug.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: titleFromSlug(slug) };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  return <ProductDetailsContent slug={slug} />;
}
