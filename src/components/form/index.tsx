'use client';

import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  FormProvider,
  useFormContext,
  type FieldError,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from 'react-hook-form';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export interface FormProps<TValues extends FieldValues> {
  form: UseFormReturn<TValues>;
  onSubmit: (values: TValues) => Promise<void> | void;
  children: ReactNode;
  className?: string;
}

export function Form<TValues extends FieldValues>({
  form,
  onSubmit,
  children,
  className,
}: FormProps<TValues>) {
  const submittingRef = useRef(false);

  const handleValid = async (values: TValues) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      await onSubmit(values);
    } finally {
      submittingRef.current = false;
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    void form.handleSubmit(handleValid)(e);
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit} noValidate className={cn('space-y-4', className)}>
        {children}
      </form>
    </FormProvider>
  );
}

function getFieldError(errors: Record<string, unknown>, name: string): FieldError | undefined {
  const parts = name.split('.');
  let current: unknown = errors;
  for (const part of parts) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current && typeof current === 'object' && 'message' in current
    ? (current as FieldError)
    : undefined;
}

export interface FormFieldProps {
  name: string;
  label: string;
  required?: boolean;
  hint?: string;
  children: (props: {
    id: string;
    describedBy: string | undefined;
    invalid: boolean;
  }) => ReactNode;
  className?: string;
}

export function FormField({
  name,
  label,
  required,
  hint,
  children,
  className,
}: FormFieldProps) {
  const id = useId();
  const {
    formState: { errors },
  } = useFormContext();
  const err = getFieldError(errors as Record<string, unknown>, name);
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = err?.message ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
        {required ? (
          <span className="ml-0.5 text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      {children({ id, describedBy, invalid: Boolean(err) })}
      {hint && !err ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {err?.message ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {String(err.message)}
        </p>
      ) : null}
    </div>
  );
}

export interface FormInputProps<TValues extends FieldValues = FieldValues>
  extends Omit<ComponentProps<typeof Input>, 'name'> {
  name: Path<TValues>;
  label: string;
  hint?: string;
}

export function FormInput<TValues extends FieldValues = FieldValues>({
  name,
  label,
  hint,
  required,
  className,
  ...rest
}: FormInputProps<TValues>) {
  const { register } = useFormContext<TValues>();

  return (
    <FormField name={String(name)} label={label} required={required} hint={hint}>
      {({ id, describedBy, invalid }) => (
        <Input
          id={id}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          required={required}
          className={cn(invalid && 'border-destructive focus-visible:ring-destructive', className)}
          {...register(name)}
          {...rest}
        />
      )}
    </FormField>
  );
}

export function FormPassword<TValues extends FieldValues = FieldValues>({
  name,
  label,
  hint,
  required,
  className,
  ...rest
}: Omit<FormInputProps<TValues>, 'type'>) {
  const [visible, setVisible] = useState(false);
  const { register } = useFormContext<TValues>();

  return (
    <FormField name={String(name)} label={label} required={required} hint={hint}>
      {({ id, describedBy, invalid }) => (
        <div className="relative">
          <Input
            id={id}
            type={visible ? 'text' : 'password'}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            required={required}
            className={cn(
              'pr-10',
              invalid && 'border-destructive focus-visible:ring-destructive',
              className
            )}
            {...register(name)}
            {...rest}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            className="absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground"
          >
            {visible ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </FormField>
  );
}

export interface FormTextareaProps<TValues extends FieldValues = FieldValues>
  extends Omit<ComponentProps<'textarea'>, 'name'> {
  name: Path<TValues>;
  label: string;
  hint?: string;
}

export function FormTextarea<TValues extends FieldValues = FieldValues>({
  name,
  label,
  hint,
  required,
  className,
  ...rest
}: FormTextareaProps<TValues>) {
  const { register } = useFormContext<TValues>();

  return (
    <FormField name={String(name)} label={label} required={required} hint={hint}>
      {({ id, describedBy, invalid }) => (
        <textarea
          id={id}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          required={required}
          className={cn(
            'flex min-h-[88px] w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none',
            invalid && 'border-destructive',
            className
          )}
          {...register(name)}
          {...rest}
        />
      )}
    </FormField>
  );
}

export interface FormCheckboxProps<TValues extends FieldValues = FieldValues>
  extends Omit<ComponentProps<'input'>, 'name' | 'type'> {
  name: Path<TValues>;
  label: ReactNode;
}

export function FormCheckbox<TValues extends FieldValues = FieldValues>({
  name,
  label,
  className,
  ...rest
}: FormCheckboxProps<TValues>) {
  const id = useId();
  const {
    register,
    formState: { errors },
  } = useFormContext<TValues>();
  const err = getFieldError(errors as Record<string, unknown>, String(name));
  const errorId = err?.message ? `${id}-error` : undefined;

  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex items-start gap-2.5">
        <input
          id={id}
          type="checkbox"
          aria-invalid={Boolean(err) || undefined}
          aria-describedby={errorId}
          className="mt-0.5 h-4 w-4 cursor-pointer rounded border-input accent-primary"
          {...register(name)}
          {...rest}
        />
        <label htmlFor={id} className="cursor-pointer text-sm leading-snug text-foreground">
          {label}
        </label>
      </div>
      {err?.message ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {String(err.message)}
        </p>
      ) : null}
    </div>
  );
}

export function FormError({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export interface SubmitButtonProps extends ComponentProps<typeof Button> {
  pending?: boolean;
  pendingLabel?: string;
}

export function SubmitButton({
  pending,
  pendingLabel = 'Please wait...',
  children,
  disabled,
  ...rest
}: SubmitButtonProps) {
  const {
    formState: { isSubmitting },
  } = useFormContext();
  const isBusy = Boolean(pending || isSubmitting);

  return (
    <Button type="submit" disabled={disabled || isBusy} {...rest}>
      {isBusy ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{pendingLabel}</span>
        </>
      ) : (
        children
      )}
    </Button>
  );
}
