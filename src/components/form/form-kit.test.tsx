import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { z } from 'zod';
import { ApiError } from '@/lib/api/api-error';
import { useZodForm } from '@/hooks/use-zod-form';
import { Form, FormError, FormInput, SubmitButton } from './index';

const demoSchema = z.object({
  email: z.string().email('Valid email required'),
  name: z.string().min(2, 'Name too short'),
});

type DemoValues = z.infer<typeof demoSchema>;

function DemoForm({
  onSubmit,
  serverError,
}: {
  onSubmit: (v: DemoValues) => Promise<void> | void;
  serverError?: ApiError;
}) {
  const form = useZodForm(demoSchema, { defaultValues: { email: '', name: '' } });

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        if (serverError) {
          form.applyServerErrors(serverError, { silentToast: true });
          return;
        }
        await onSubmit(values);
      }}
    >
      <FormError message={form.formError} />
      <FormInput<DemoValues> name="email" label="Email" type="email" required />
      <FormInput<DemoValues> name="name" label="Name" required />
      <SubmitButton>Submit</SubmitButton>
    </Form>
  );
}

describe('src/components/form & useZodForm (Standing Rule B)', () => {
  it('focuses the first invalid field, sets aria-invalid and aria-describedby on failed submit', async () => {
    const onSubmit = vi.fn();
    render(<DemoForm onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => {
      const emailInput = screen.getByLabelText(/email/i);
      expect(emailInput.getAttribute('aria-invalid')).toBe('true');
      const errId = emailInput.getAttribute('aria-describedby');
      expect(errId).toBeTruthy();
      expect(document.getElementById(errId!)?.textContent).toBe('Valid email required');
      expect(document.activeElement).toBe(emailInput);
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('maps server 422 field errors onto matching inputs and focuses the first one', async () => {
    const serverError = new ApiError({
      status: 422,
      message: 'Validation failed',
      fieldErrors: [{ field: 'name', message: 'Name already taken' }],
    });
    render(<DemoForm onSubmit={vi.fn()} serverError={serverError} />);

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByLabelText(/name/i), { target: { value: 'Nadia' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => {
      const nameInput = screen.getByLabelText(/name/i);
      expect(screen.getByText('Name already taken')).toBeTruthy();
      expect(document.activeElement).toBe(nameInput);
    });
  });

  it('blocks double-submit while pending', async () => {
    let resolveSubmit!: () => void;
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSubmit = resolve;
        })
    );

    render(<DemoForm onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByLabelText(/name/i), { target: { value: 'Nadia' } });

    const btn = screen.getByRole('button', { name: 'Submit' });
    fireEvent.click(btn);
    fireEvent.click(btn);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    resolveSubmit();
  });
});
