import { Container } from '@/components/common/container';
import { SectionHeader } from '@/components/common/section-header';
import { ProductGrid } from '@/components/product/product-grid';
import { getHomeSections, getSectionProducts } from '@/features/home/api';
import type { HomeSectionDto } from '@/features/home/types';

async function SingleMerchandisingSection({ section }: { section: HomeSectionDto }) {
  const products = await getSectionProducts(section.slug, 8);
  if (products.length === 0) return null;

  return (
    <section className="py-12 sm:py-16">
      <Container className="space-y-8">
        <SectionHeader
          title={section.name}
          subtitle={section.description ?? undefined}
          viewAllHref={`/sections/${encodeURIComponent(section.slug)}`}
        />
        <ProductGrid products={products} />
      </Container>
    </section>
  );
}

export async function MerchandisingSections() {
  const sections = await getHomeSections();
  if (sections.length === 0) return null;

  return (
    <>
      {sections.map((section) => (
        <SingleMerchandisingSection key={section.id} section={section} />
      ))}
    </>
  );
}
