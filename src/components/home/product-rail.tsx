import { Product } from '@/types';
import { ProductCard } from '@/components/product/product-card';

export interface ProductRailProps {
  products: Product[];
  onAddToCart?: (productId: string) => void;
}

/**
 * A product row: swipeable on phones (the next card peeks in), a grid from md up.
 * The negative margins let the scroller run to the screen edge inside the container.
 */
export function ProductRail({ products, onAddToCart }: ProductRailProps) {
  return (
    <ul className="relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4">
      {products.map((product) => (
        <li key={product.id} className="w-[10.5rem] shrink-0 snap-start sm:w-48 md:w-auto">
          <ProductCard product={product} onAddToCart={onAddToCart} className="h-full" />
        </li>
      ))}
    </ul>
  );
}
