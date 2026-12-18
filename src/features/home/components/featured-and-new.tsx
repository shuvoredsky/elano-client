import { Container } from '@/components/common/container';
import { SectionHeader } from '@/components/common/section-header';
import { ProductGrid } from '@/components/product/product-grid';
import { getFeaturedProducts, getNewArrivals } from '@/features/home/api';
import { UI_STRINGS } from '@/lib/i18n/strings';

export async function NewArrivalsSection() {
  const products = await getNewArrivals(8);
  if (products.length === 0) return null;

  return (
    <section className="py-12 sm:py-16">
      <Container className="space-y-8">
        <SectionHeader
          title={UI_STRINGS.home.newArrivalsHeading}
          viewAllHref="/products?sortBy=newest"
        />
        <ProductGrid products={products} />
      </Container>
    </section>
  );
}

export async function FeaturedProductsSection() {
  const products = await getFeaturedProducts(8);
  if (products.length === 0) return null;

  return (
    <section className="border-t border-border bg-surface/40 py-12 sm:py-16">
      <Container className="space-y-8">
        <SectionHeader
          title={UI_STRINGS.home.featuredHeading}
          viewAllHref="/products?featured=true"
        />
        <ProductGrid products={products} />
      </Container>
    </section>
  );
}
