'use client';

import { ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAddToCart } from '@/features/cart/hooks';
import { UI_STRINGS } from '@/lib/i18n/strings';

export interface QuickAddButtonProps {
  variantId: string;
  productName: string;
}

export function QuickAddButton({ variantId, productName }: QuickAddButtonProps) {
  const addToCart = useAddToCart();

  function handleAdd() {
    if (addToCart.isPending) return;
    addToCart.mutate({ variantId, quantity: 1, productName });
  }

  return (
    <Button
      type="button"
      size="sm"
      disabled={addToCart.isPending}
      onClick={handleAdd}
      aria-label={`${UI_STRINGS.home.addToBag}: ${productName}`}
      className="w-full"
    >
      <ShoppingBag className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
      <span>{addToCart.isPending ? UI_STRINGS.home.adding : UI_STRINGS.home.addToBag}</span>
    </Button>
  );
}
