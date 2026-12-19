'use client';

import { useCallback, useState } from 'react';
import {
  useForm,
  type FieldValues,
  type Path,
  type UseFormProps,
  type UseFormReturn,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { extractFieldErrors, mapApiErrorToUserMessage } from '@/lib/errors';

// Disable Zod v4 JIT (`new Function`) so strict CSP without 'unsafe-eval' triggers zero violations
z.config({ jitless: true });

export interface UseZodFormReturn<TValues extends FieldValues> extends UseFormReturn<TValues> {
  formError: string | null;
  clearFormError: () => void;
  focusField: (name: Path<TValues>) => void;
  applyServerErrors: (error: unknown, options?: { silentToast?: boolean }) => void;
}

/**
 * Standardized React Hook Form + Zod hook enforcing DIANO Standing Rule B:
 * - mode: 'onTouched', reValidateMode: 'onChange', shouldFocusError: true
 * - Automatic focus + scroll-into-view on first invalid field
 * - Maps backend field errors via `setError` + form-level alert & toast for non-field errors
 */
export function useZodForm<TSchema extends z.ZodType<FieldValues>>(
  schema: TSchema,
  options?: Omit<UseFormProps<z.output<TSchema>>, 'resolver'>
): UseZodFormReturn<z.output<TSchema>> {
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<z.output<TSchema>>({
    mode: 'onTouched',
    reValidateMode: 'onChange',
    shouldFocusError: true,
    ...options,
    resolver: zodResolver(
      schema as unknown as Parameters<typeof zodResolver>[0]
    ) as unknown as UseFormProps<z.output<TSchema>>['resolver'],
  });

  const focusField = useCallback(
    (name: Path<z.output<TSchema>>) => {
      form.setFocus(name);
      if (typeof document !== 'undefined') {
        const el = document.querySelector<HTMLElement>(`[name="${CSS.escape(String(name))}"]`);
        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    },
    [form]
  );

  const applyServerErrors = useCallback(
    (error: unknown, opts?: { silentToast?: boolean }) => {
      const fieldErrors = extractFieldErrors(error);
      if (fieldErrors.length > 0) {
        fieldErrors.forEach((fe, idx) => {
          const fieldName = fe.field as Path<z.output<TSchema>>;
          form.setError(fieldName, { type: 'server', message: fe.message });
          if (idx === 0) {
            focusField(fieldName);
          }
        });
        setFormError(null);
        return;
      }

      const message = mapApiErrorToUserMessage(error);
      setFormError(message);
      if (!opts?.silentToast) {
        void import('@/lib/notify').then(({ notify }) => notify.error(message));
      }
    },
    [focusField, form]
  );

  return {
    ...form,
    formError,
    clearFormError: () => setFormError(null),
    focusField,
    applyServerErrors,
  };
}
