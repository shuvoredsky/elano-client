import type { ReactNode } from 'react';
import { StorefrontShell } from '@/components/layout/storefront-shell';
import { Providers } from '@/lib/query/providers';

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <Providers>
      <StorefrontShell>{children}</StorefrontShell>
    </Providers>
  );
}
