import type { ReactNode } from 'react';
import { CheckoutHeader } from '@/components/layout/checkout-header';
import { Providers } from '@/lib/query/providers';

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <CheckoutHeader />
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
      </div>
    </Providers>
  );
}
