import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ShoppingBag } from 'lucide-react';
import { Container } from '@/components/common/container';
import { EmptyState } from '@/components/common/empty-state';
import { PriceBlock } from '@/components/common/price-block';
import { RatingStars } from '@/components/common/rating-stars';
import { SectionHeader } from '@/components/common/section-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = {
  title: 'Design System Showcase (Dev Only)',
  robots: { index: false, follow: false },
};

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  return (
    <Container className="space-y-12 py-12">
      <div className="space-y-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
          Dev Only · Noindex
        </p>
        <h1 className="font-serif text-4xl font-medium text-foreground">DIANO Design System</h1>
        <p className="text-sm text-muted-foreground">
          Warm Ivory / Sand / Espresso editorial palette with Bangla + Latin typography (বাংলা ফন্ট প্রিভিউ).
        </p>
      </div>

      <Separator />

      <section className="space-y-4">
        <SectionHeader title="Buttons & Badges" subtitle="Core interactive primitives" />
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary Espresso CTA</Button>
          <Button variant="secondary">Secondary Sand</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <Badge>Default</Badge>
          <Badge variant="secondary">New Arrival</Badge>
          <Badge variant="outline">In Stock</Badge>
          <Badge variant="destructive">Out of Stock</Badge>
        </div>
      </section>

      <Separator />

      <section className="space-y-4">
        <SectionHeader title="Price Block & Rating Stars" viewAllHref="/" />
        <div className="flex flex-wrap items-center gap-8 rounded-lg border border-border bg-card p-6">
          <PriceBlock price="1850.00" size="md" />
          <PriceBlock price="1490.00" compareAtPrice="1850.00" discountLabel="Save ৳360" size="lg" />
          <RatingStars rating={4.8} reviewCount={128} size="md" />
        </div>
      </section>

      <Separator />

      <section className="space-y-4">
        <SectionHeader title="Form Inputs" />
        <div className="grid max-w-md gap-3">
          <Label htmlFor="ds-email">Email Address</Label>
          <Input id="ds-email" type="email" placeholder="customer@diano.com.bd" />
        </div>
      </section>

      <Separator />

      <section className="space-y-4">
        <SectionHeader title="Skeletons & Empty State" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2.5">
              <Skeleton className="aspect-[3/4] w-full rounded-md" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
        <EmptyState
          icon={<ShoppingBag className="h-8 w-8" strokeWidth={1.5} />}
          title="Your bag is empty"
          description="Explore our latest curated arrivals crafted for everyday elegance."
          action={<Button>Explore Collection</Button>}
        />
      </section>
    </Container>
  );
}
