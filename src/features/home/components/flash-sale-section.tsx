import dynamic from 'next/dynamic';
import { Container } from '@/components/common/container';
import { ProductGrid } from '@/components/product/product-grid';
import { getActiveFlashSale } from '@/features/home/api';
import { UI_STRINGS } from '@/lib/i18n/strings';

const FlashSaleCountdown = dynamic(
  () => import('./flash-sale-countdown').then((m) => m.FlashSaleCountdown)
);

export async function FlashSaleSection() {
  const sale = await getActiveFlashSale();
  if (!sale) return null;

  return (
    <section
      aria-label={sale.name || UI_STRINGS.home.flashSaleHeading}
      className="border-y border-border bg-surface/60 py-12 sm:py-16"
    >
      <Container className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
              {UI_STRINGS.home.flashSaleHeading}
            </p>
            <h2 className="font-serif text-2xl font-medium text-foreground sm:text-3xl">
              {sale.name}
            </h2>
          </div>
          <FlashSaleCountdown endsAt={sale.endsAt} />
        </div>

        {sale.products.length > 0 ? <ProductGrid products={sale.products} /> : null}
      </Container>
    </section>
  );
}
