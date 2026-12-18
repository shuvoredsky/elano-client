'use client';

import { MapPin, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { CustomerAddressDto } from '@/features/account/types';
import { cn } from '@/lib/utils';

export interface SavedAddressPickerProps {
  addresses: CustomerAddressDto[];
  selectedId: string | 'new' | null;
  onSelect: (id: string | 'new') => void;
}

export function SavedAddressPicker({
  addresses,
  selectedId,
  onSelect,
}: SavedAddressPickerProps) {
  if (addresses.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Saved Addresses
        </p>
        {selectedId === null ? (
          <span className="text-xs font-medium text-foreground">
            Please choose an address or enter a new one
          </span>
        ) : null}
      </div>

      <div role="radiogroup" aria-label="Saved shipping addresses" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {addresses.map((addr) => {
          const checked = selectedId === addr.id;
          return (
            <button
              key={addr.id}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => onSelect(addr.id)}
              className={cn(
                'flex cursor-pointer flex-col items-start rounded-md border p-3.5 text-left transition-colors',
                checked
                  ? 'border-primary bg-surface ring-1 ring-primary'
                  : 'border-border bg-card hover:border-foreground/50'
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  {addr.fullName}
                </span>
                {addr.isDefault ? (
                  <Badge variant="secondary" className="text-[10px]">
                    Default
                  </Badge>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{addr.phone}</p>
              <p className="mt-1 line-clamp-2 text-xs text-foreground">
                {addr.addressLine}
                {addr.area ? `, ${addr.area}` : ''}, {addr.district}
              </p>
            </button>
          );
        })}

        <button
          type="button"
          role="radio"
          aria-checked={selectedId === 'new'}
          onClick={() => onSelect('new')}
          className={cn(
            'flex min-h-[96px] cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed p-3.5 text-sm font-medium transition-colors',
            selectedId === 'new'
              ? 'border-primary bg-surface text-foreground ring-1 ring-primary'
              : 'border-border bg-card text-muted-foreground hover:border-foreground/50 hover:text-foreground'
          )}
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span>Use a new address</span>
        </button>
      </div>
    </div>
  );
}
