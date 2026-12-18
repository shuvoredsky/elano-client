'use client';

import {
  Form,
  FormCheckbox,
  FormError,
  FormField,
  FormInput,
  SubmitButton,
} from '@/components/form';
import { Button } from '@/components/ui/button';
import { useZodForm } from '@/hooks/use-zod-form';
import { addressFormSchema, type AddressFormValues } from '../schemas';
import type { CustomerAddressDto } from '../types';

export interface AddressFormProps {
  initialAddress?: CustomerAddressDto | null;
  pending?: boolean;
  onCancel: () => void;
  onSubmit: (values: AddressFormValues) => Promise<void>;
}

export function AddressForm({
  initialAddress,
  pending = false,
  onCancel,
  onSubmit,
}: AddressFormProps) {
  const form = useZodForm(addressFormSchema, {
    defaultValues: {
      type: initialAddress?.type ?? 'SHIPPING',
      isDefault: initialAddress?.isDefault ?? false,
      fullName: initialAddress?.fullName ?? '',
      phone: initialAddress?.phone ?? '',
      alternativePhone: initialAddress?.alternativePhone ?? '',
      addressLine: initialAddress?.addressLine ?? '',
      district: initialAddress?.district ?? '',
      city: initialAddress?.city ?? '',
      area: initialAddress?.area ?? '',
      postalCode: initialAddress?.postalCode ?? '',
      landmark: initialAddress?.landmark ?? '',
    },
  });

  const handleValid = async (values: AddressFormValues) => {
    form.clearFormError();
    try {
      await onSubmit(values);
    } catch (err) {
      form.applyServerErrors(err);
    }
  };

  return (
    <Form form={form} onSubmit={handleValid} className="space-y-4">
      <FormError message={form.formError} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField name="type" label="Address Type" required>
          {({ id, describedBy, invalid }) => (
            <select
              id={id}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              {...form.register('type')}
              className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none"
            >
              <option value="SHIPPING">Shipping</option>
              <option value="BILLING">Billing</option>
            </select>
          )}
        </FormField>

        <FormInput<AddressFormValues>
          name="fullName"
          label="Recipient Name"
          autoComplete="name"
          placeholder="Full name"
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormInput<AddressFormValues>
          name="phone"
          label="Phone Number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="017XXXXXXXX"
          required
        />

        <FormInput<AddressFormValues>
          name="alternativePhone"
          label="Alternative Phone (optional)"
          type="tel"
          inputMode="tel"
          placeholder="018XXXXXXXX"
        />
      </div>

      <FormInput<AddressFormValues>
        name="addressLine"
        label="Street Address"
        autoComplete="street-address"
        placeholder="House, road, apartment or building"
        required
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormInput<AddressFormValues>
          name="district"
          label="District"
          placeholder="e.g. Dhaka"
          required
        />
        <FormInput<AddressFormValues>
          name="city"
          label="City"
          placeholder="e.g. Dhaka"
          required
        />
        <FormInput<AddressFormValues>
          name="area"
          label="Area / Thana (optional)"
          placeholder="e.g. Dhanmondi"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormInput<AddressFormValues>
          name="postalCode"
          label="Postal Code (optional)"
          inputMode="numeric"
          placeholder="e.g. 1209"
        />
        <FormInput<AddressFormValues>
          name="landmark"
          label="Landmark (optional)"
          placeholder="Nearby landmark"
        />
      </div>

      <FormCheckbox<AddressFormValues>
        name="isDefault"
        label="Set as my default address"
      />

      <div className="flex items-center gap-2.5 pt-2">
        <SubmitButton pending={pending} pendingLabel="Saving...">
          {initialAddress ? 'Update Address' : 'Save Address'}
        </SubmitButton>
        <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </Form>
  );
}
