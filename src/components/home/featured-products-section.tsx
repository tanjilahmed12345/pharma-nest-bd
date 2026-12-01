import { Product } from '@/types';
import { SectionHeader } from '@/components/ui/section-header';
import { ProductRail } from './product-rail';

export interface FeaturedProductsSectionProps {
  products: Product[];
  title: string;
  subtitle?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  onAddToCart?: (productId: string) => void;
}

export function FeaturedProductsSection({
  products,
  title,
  subtitle,
  viewAllHref = '/shop',
  viewAllLabel,
  onAddToCart,
}: FeaturedProductsSectionProps) {
  if (products.length === 0) return null;

  return (
    <section className="py-6 md:py-8">
      <div className="container-custom">
        <SectionHeader title={title} subtitle={subtitle} viewAllHref={viewAllHref} viewAllLabel={viewAllLabel} />
        <ProductRail products={products} onAddToCart={onAddToCart} />
      </div>
    </section>
  );
}
