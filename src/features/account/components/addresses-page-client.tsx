'use client';

import { useState } from 'react';
import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { EmptyState } from '@/components/common/empty-state';
import { QueryErrorState } from '@/components/common/query-error-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { UI_STRINGS } from '@/lib/i18n/strings';
import {
  useCreateAddress,
  useCustomerAddresses,
  useDeleteAddress,
  useUpdateAddress,
} from '../hooks';
import type { AddressFormValues } from '../schemas';
import type { CustomerAddressDto } from '../types';
import { AddressForm } from './address-form';

const MAX_ADDRESSES = 10;

function toAddressPayload(values: AddressFormValues) {
  return {
    type: values.type,
    isDefault: values.isDefault,
    fullName: values.fullName,
    phone: values.phone,
    ...(values.alternativePhone ? { alternativePhone: values.alternativePhone } : {}),
    addressLine: values.addressLine,
    district: values.district,
    city: values.city,
    ...(values.area ? { area: values.area } : {}),
    ...(values.postalCode ? { postalCode: values.postalCode } : {}),
    ...(values.landmark ? { landmark: values.landmark } : {}),
  };
}

export function AddressesPageClient() {
  const { data: addresses = [], isLoading, isError, refetch } = useCustomerAddresses();
  const createAddress = useCreateAddress();
  const updateAddress = useUpdateAddress();
  const deleteAddress = useDeleteAddress();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerAddressDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerAddressDto | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-48" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-44 rounded-md" />
          <Skeleton className="h-44 rounded-md" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <QueryErrorState
        message={UI_STRINGS.errors.genericErrorDescription}
        onRetry={() => void refetch()}
      />
    );
  }

  const atLimit = addresses.length >= MAX_ADDRESSES;

  const openAddForm = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEditForm = (addr: CustomerAddressDto) => {
    setEditing(addr);
    setFormOpen(true);
  };

  const handleSave = async (values: AddressFormValues) => {
    const payload = toAddressPayload(values);
    if (editing) {
      await updateAddress.mutateAsync({ addressId: editing.id, data: payload });
    } else {
      await createAddress.mutateAsync(payload);
    }
    setFormOpen(false);
    setEditing(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteAddress.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-medium text-foreground">Saved Addresses</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage delivery and billing addresses ({addresses.length}/{MAX_ADDRESSES}).
          </p>
        </div>

        {!formOpen ? (
          <Button
            type="button"
            size="sm"
            disabled={atLimit}
            onClick={openAddForm}
          >
            <Plus className="mr-1.5 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Add Address</span>
          </Button>
        ) : null}
      </div>

      {atLimit && !formOpen ? (
        <p className="text-xs text-muted-foreground">
          You have reached the maximum of {MAX_ADDRESSES} saved addresses. Remove an existing
          address to add a new one.
        </p>
      ) : null}

      {formOpen ? (
        <div className="rounded-md border border-border bg-card p-6">
          <h3 className="mb-4 font-heading text-xl font-medium text-foreground">
            {editing ? 'Edit Address' : 'New Address'}
          </h3>
          <AddressForm
            key={editing?.id ?? 'new'}
            initialAddress={editing}
            pending={createAddress.isPending || updateAddress.isPending}
            onCancel={() => {
              setFormOpen(false);
              setEditing(null);
            }}
            onSubmit={handleSave}
          />
        </div>
      ) : null}

      {addresses.length === 0 && !formOpen ? (
        <EmptyState
          icon={<MapPin className="h-7 w-7" strokeWidth={1.5} aria-hidden="true" />}
          title="No saved addresses yet"
          description="Add a shipping or billing address to check out faster."
          action={
            <Button type="button" size="sm" onClick={openAddForm}>
              Add Your First Address
            </Button>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {addresses.map((addr) => (
            <li
              key={addr.id}
              className="flex flex-col justify-between rounded-md border border-border bg-card p-5"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-[11px]">
                    {addr.type === 'BILLING' ? 'Billing' : 'Shipping'}
                  </Badge>
                  {addr.isDefault ? (
                    <Badge variant="secondary" className="text-[11px]">
                      Default
                    </Badge>
                  ) : null}
                </div>

                <p className="text-sm font-semibold text-foreground">{addr.fullName}</p>
                <p className="text-xs text-muted-foreground">
                  {addr.phone}
                  {addr.alternativePhone ? ` · ${addr.alternativePhone}` : ''}
                </p>
                <p className="text-sm leading-relaxed text-foreground">
                  {addr.addressLine}
                  {addr.area ? `, ${addr.area}` : ''}
                  {`, ${addr.city}, ${addr.district}`}
                  {addr.postalCode ? ` - ${addr.postalCode}` : ''}
                </p>
                {addr.landmark ? (
                  <p className="text-xs text-muted-foreground">Landmark: {addr.landmark}</p>
                ) : null}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openEditForm(addr)}
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  Edit
                </Button>

                {!addr.isDefault ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={updateAddress.isPending}
                    onClick={() =>
                      updateAddress.mutate({ addressId: addr.id, data: { isDefault: true } })
                    }
                  >
                    <Star className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    Set Default
                  </Button>
                ) : null}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(addr)}
                  className="ml-auto text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Address"
        description={
          deleteTarget
            ? `Are you sure you want to remove the address for ${deleteTarget.fullName}?`
            : ''
        }
        confirmLabel="Delete Address"
        destructive
        pending={deleteAddress.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
