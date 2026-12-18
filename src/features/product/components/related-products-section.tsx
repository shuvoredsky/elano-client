import { SectionHeader } from '@/components/common/section-header';
import { ProductGrid } from '@/components/product/product-grid';
import { getRelatedProducts } from '@/features/catalog/api';

export interface RelatedProductsSectionProps {
  slug: string;
  categoryHref?: string;
}

export async function RelatedProductsSection({
  slug,
  categoryHref,
}: RelatedProductsSectionProps) {
  const related = await getRelatedProducts(slug);
  if (related.length === 0) return null;

  return (
    <section
      aria-label="You Might Also Like"
      className="mt-14 border-t border-border pt-10 sm:mt-16 sm:pt-12"
    >
      <SectionHeader
        title="You Might Also Like"
        viewAllHref={categoryHref}
        className="mb-6"
      />
      <ProductGrid products={related} />
    </section>
  );
}
