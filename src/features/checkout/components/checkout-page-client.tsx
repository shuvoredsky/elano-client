'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Banknote,
  CreditCard,
  Lock,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { EmptyState } from '@/components/common/empty-state';
import { QueryErrorState } from '@/components/common/query-error-state';
import {
  Form,
  FormCheckbox,
  FormError,
  FormInput,
  FormTextarea,
  SubmitButton,
} from '@/components/form';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCustomerAddresses } from '@/features/account/hooks';
import { useSession } from '@/features/auth/hooks';
import { useCart, useValidateCart } from '@/features/cart/hooks';
import type { CartValidationIssueDto } from '@/features/cart/types';
import { useZodForm } from '@/hooks/use-zod-form';
import { UI_STRINGS } from '@/lib/i18n/strings';
import { formatBDT } from '@/lib/money';
import { cn } from '@/lib/utils';
import { recordCheckoutEvent } from '../api';
import { classifyCheckoutError } from '../errors';
import {
  updateCheckoutCustomerInfo,
  updateCheckoutDeliveryMethod,
  updateCheckoutPaymentMethod,
  updateCheckoutShippingInfo,
  useCreateCheckoutSession,
  useInitiatePayment,
  usePlaceOrder,
  useShippingMethods,
  useUpdateDeliveryMethod,
  useUpdatePaymentMethod,
} from '../hooks';
import { IdempotencyKeyManager } from '../idempotency';
import { checkoutFormSchema, type CheckoutFormValues } from '../schemas';
import type { CheckoutSessionDto, PaymentProvider } from '../types';
import { CheckoutSummary } from './checkout-summary';
import { SavedAddressPicker } from './saved-address-picker';

function isBlockingCartIssue(issue: CartValidationIssueDto): boolean {
  return (
    issue.issue === 'OUT_OF_STOCK' ||
    issue.issue === 'INSUFFICIENT_STOCK' ||
    issue.issue === 'UNAVAILABLE'
  );
}

export function CheckoutPageClient() {
  const router = useRouter();
  const { status: authStatus, user } = useSession();
  const { data: cart, isLoading: cartLoading, isError: cartError, refetch: refetchCart } = useCart();
  const validateCart = useValidateCart();
  const createSession = useCreateCheckoutSession();
  const { data: savedAddresses = [] } = useCustomerAddresses();

  const [session, setSession] = useState<CheckoutSessionDto | null>(null);
  const [sessionInitError, setSessionInitError] = useState<string | null>(null);
  const [blockingIssues, setBlockingIssues] = useState<CartValidationIssueDto[]>([]);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string | 'new' | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isPlacing, setIsPlacing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  const sessionBootstrappedRef = useRef(false);
  const addressPrefilledRef = useRef(false);
  const submittingRef = useRef(false);
  const cartSignatureRef = useRef<string | null>(null);
  const idempotencyRef = useRef(new IdempotencyKeyManager());

  const form = useZodForm(checkoutFormSchema, {
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      consentForRecovery: false,
      address: '',
      district: '',
      area: '',
      deliveryMethodCode: '',
      paymentProvider: 'COD',
      customerNotes: '',
    },
  });

  const watchedDistrict = form.watch('district');
  const watchedDeliveryCode = form.watch('deliveryMethodCode');
  const watchedPayment = form.watch('paymentProvider');

  // Debounce district input (400ms) so typing does not fire a shipping request per keystroke (prevents 429 rate-limit)
  const [debouncedDistrict, setDebouncedDistrict] = useState(watchedDistrict);
  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedDistrict(watchedDistrict), 400);
    return () => window.clearTimeout(id);
  }, [watchedDistrict]);

  const shippingQuery = useShippingMethods(debouncedDistrict, session?.totals.subtotal);
  const updateDelivery = useUpdateDeliveryMethod(session?.sessionId ?? null);
  const updatePayment = useUpdatePaymentMethod(session?.sessionId ?? null);
  const placeOrder = usePlaceOrder();
  const initiatePayment = useInitiatePayment();

  const cartHasItems = (cart?.items.length ?? 0) > 0;
  const cartSignature = `${cart?.items.length ?? 0}:${cart?.totals.subtotal ?? '0'}`;

  const initSession = useCallback(async () => {
    setSessionInitError(null);
    try {
      const validation = await validateCart.mutateAsync();
      const blockers = validation.issues.filter(isBlockingCartIssue);
      setBlockingIssues(blockers);
      if (blockers.length > 0) return;

      const created = await createSession.mutateAsync();
      setSession(created);
      cartSignatureRef.current = cartSignature;
      if (created.deliveryMethod?.code) {
        form.setValue('deliveryMethodCode', created.deliveryMethod.code);
      }
      if (created.paymentMethod.selected) {
        form.setValue('paymentProvider', created.paymentMethod.selected);
      }
      void recordCheckoutEvent(created.sessionId, 'CHECKOUT_STARTED', { step: 'checkout' });
    } catch (err) {
      setSessionInitError(classifyCheckoutError(err).message);
    }
  }, [cartSignature, createSession, form, validateCart]);

  // Track offline/online state, cross-tab cart updates on tab focus, and bfcache Back from SSLCOMMERZ
  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible' || submittingRef.current || !sessionBootstrappedRef.current) {
        return;
      }
      void refetchCart().then((result) => {
        const nextCart = result.data;
        if (!nextCart) return;
        const nextSig = `${nextCart.items.length}:${nextCart.totals.subtotal}`;
        if (cartSignatureRef.current && nextSig !== cartSignatureRef.current && nextCart.items.length > 0) {
          cartSignatureRef.current = nextSig;
          void initSession();
          void import('@/lib/notify').then(({ notify }) =>
            notify.info('Your bag changed in another tab. Checkout summary refreshed.', {
              id: 'diano:checkout-cart-sync',
            })
          );
        }
      });
    };

    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      submittingRef.current = false;
      setIsPlacing(false);
      void refetchCart();
      if (sessionBootstrappedRef.current) {
        void initSession();
      }
    };

    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pageshow', onPageShow);

    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [initSession, refetchCart]);

  // Bootstrap checkout session once when cart loads with items
  useEffect(() => {
    if (cartLoading || !cartHasItems || sessionBootstrappedRef.current) return;
    sessionBootstrappedRef.current = true;
    void initSession();
  }, [cartLoading, cartHasItems, initSession]);

  // Pre-fill contact details for authenticated users
  useEffect(() => {
    if (authStatus !== 'authenticated' || !user) return;
    if (!form.getValues('name') && user.name) form.setValue('name', user.name);
    if (!form.getValues('email') && user.email) form.setValue('email', user.email);
    if (!form.getValues('phone') && user.phone) form.setValue('phone', user.phone);
  }, [authStatus, user, form]);

  // Decision 2: pre-select default SHIPPING address for logged-in customers (never auto-pick first if no default)
  const defaultShippingAddress = useMemo(
    () =>
      authStatus === 'authenticated'
        ? (savedAddresses.find((a) => a.isDefault && a.type === 'SHIPPING') ?? null)
        : null,
    [authStatus, savedAddresses]
  );
  const effectiveSelectedAddressId = selectedAddressId ?? defaultShippingAddress?.id ?? null;

  useEffect(() => {
    if (!defaultShippingAddress || addressPrefilledRef.current) {
      return;
    }
    addressPrefilledRef.current = true;
    form.setValue('name', defaultShippingAddress.fullName, { shouldValidate: true });
    form.setValue('phone', defaultShippingAddress.phone, { shouldValidate: true });
    form.setValue('address', defaultShippingAddress.addressLine, { shouldValidate: true });
    form.setValue('district', defaultShippingAddress.district, { shouldValidate: true });
    form.setValue('area', defaultShippingAddress.area || defaultShippingAddress.city, {
      shouldValidate: true,
    });
  }, [defaultShippingAddress, form]);

  const handleSelectSavedAddress = (id: string | 'new') => {
    setSelectedAddressId(id);
    if (id === 'new') {
      form.setValue('address', '');
      form.setValue('district', '');
      form.setValue('area', '');
      return;
    }
    const found = savedAddresses.find((a) => a.id === id);
    if (!found) return;
    form.setValue('name', found.fullName, { shouldValidate: true });
    form.setValue('phone', found.phone, { shouldValidate: true });
    form.setValue('address', found.addressLine, { shouldValidate: true });
    form.setValue('district', found.district, { shouldValidate: true });
    form.setValue('area', found.area || found.city, { shouldValidate: true });
  };

  const handleSelectDeliveryMethod = async (code: string) => {
    form.setValue('deliveryMethodCode', code, { shouldValidate: true });
    if (!session) return;
    try {
      const updated = await updateDelivery.mutateAsync(code);
      setSession(updated);
    } catch (err) {
      const classified = classifyCheckoutError(err);
      if (classified.kind === 'SESSION_EXPIRED') {
        sessionBootstrappedRef.current = false;
        void initSession();
      }
      const { notify } = await import('@/lib/notify');
      notify.error(classified.message, { id: 'diano:checkout-delivery' });
    }
  };

  const handleSelectPaymentProvider = async (provider: PaymentProvider) => {
    form.setValue('paymentProvider', provider, { shouldValidate: true });
    if (!session) return;
    try {
      const updated = await updatePayment.mutateAsync(provider);
      setSession(updated);
    } catch {
      // Will also be synced on submit
    }
  };

  const executeOrderSubmit = async (values: CheckoutFormValues) => {
    if (!session) return;
    submittingRef.current = true;
    setIsPlacing(true);
    setSubmitError(null);
    form.clearFormError();

    const fingerprint = [
      session.sessionId,
      values.name,
      values.phone,
      values.address,
      values.district,
      values.area,
      values.deliveryMethodCode,
      values.paymentProvider,
      values.customerNotes,
      session.totals.grandTotal,
    ].join('|');

    const idempotencyKey = idempotencyRef.current.getKey(fingerprint);

    try {
      // 1. Persist latest checkout steps onto the active session (parallelize independent steps & skip unchanged ones)
      await Promise.all([
        updateCheckoutCustomerInfo(session.sessionId, {
          name: values.name,
          phone: values.phone,
          email: values.email || undefined,
          consentForRecovery: values.consentForRecovery,
        }),
        updateCheckoutShippingInfo(session.sessionId, {
          address: values.address,
          district: values.district,
          area: values.area,
        }),
      ]);

      let latestSession = session;
      if (session.deliveryMethod?.code !== values.deliveryMethodCode) {
        latestSession = await updateCheckoutDeliveryMethod(
          session.sessionId,
          values.deliveryMethodCode
        );
      }
      if (latestSession.paymentMethod.selected !== values.paymentProvider) {
        latestSession = await updateCheckoutPaymentMethod(
          session.sessionId,
          values.paymentProvider
        );
      }
      setSession(latestSession);

      // 2. Place order with stable Idempotency-Key
      const order = await placeOrder.mutateAsync({
        checkoutSessionId: session.sessionId,
        idempotencyKey,
        customerNotes: values.customerNotes || undefined,
      });

      // Reset idempotency key after confirmed order creation
      idempotencyRef.current.reset();

      if (values.paymentProvider === 'COD') {
        const params = new URLSearchParams({
          orderId: order.id,
          orderNumber: order.orderNumber,
          method: 'COD',
          total: order.grandTotal,
        });
        router.replace(`/checkout/confirmation?${params.toString()}`);
        return;
      }

      // 3. SSLCOMMERZ: initiate payment & perform full-page redirect to validated https:// gatewayUrl
      const initRes = await initiatePayment.mutateAsync(order.id);
      window.location.assign(initRes.gatewayUrl);
    } catch (err) {
      const classified = classifyCheckoutError(err);

      if (classified.kind === 'AUTH_EXPIRED') {
        const { notify } = await import('@/lib/notify');
        notify.error(classified.message, { id: 'diano:checkout-auth-expired' });
        router.replace('/login?returnTo=%2Fcheckout');
        return;
      }

      if (classified.kind === 'SESSION_EXPIRED') {
        idempotencyRef.current.reset();
        setSubmitError(classified.message);
        const { notify } = await import('@/lib/notify');
        notify.error(classified.message, { id: 'diano:checkout-expired' });
        sessionBootstrappedRef.current = false;
        await initSession();
        return;
      }

      if (classified.kind === 'PRICE_CHANGED' || classified.kind === 'OUT_OF_STOCK') {
        idempotencyRef.current.reset();
        setSubmitError(classified.message);
        const { notify } = await import('@/lib/notify');
        notify.error(classified.message, { id: 'diano:checkout-drift' });
        await refetchCart();
        sessionBootstrappedRef.current = false;
        await initSession();
        return;
      }

      if (classified.kind === 'COUPON_ERROR') {
        idempotencyRef.current.reset();
        setAppliedCouponCode(null);
        setSubmitError(classified.message);
        const { notify } = await import('@/lib/notify');
        notify.error(classified.message, { id: 'diano:checkout-coupon-submit' });
        await initSession();
        return;
      }

      if (classified.kind === 'IDEMPOTENCY_CONFLICT') {
        idempotencyRef.current.reset();
        setSubmitError(classified.message);
        const { notify } = await import('@/lib/notify');
        notify.error(classified.message, { id: 'diano:checkout-idem' });
        return;
      }

      setSubmitError(classified.message);
      form.applyServerErrors(err, { silentToast: true });
      const { notify } = await import('@/lib/notify');
      notify.error(classified.message, { id: 'diano:checkout-submit-err' });
    } finally {
      submittingRef.current = false;
      setIsPlacing(false);
    }
  };

  const handleSubmitOrder = async (values: CheckoutFormValues) => {
    if (!session || submittingRef.current || blockingIssues.length > 0) return;

    if (isOffline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      const msg = UI_STRINGS.errors.networkOffline;
      setSubmitError(msg);
      const { notify } = await import('@/lib/notify');
      notify.error(msg, { id: 'diano:checkout-offline' });
      return;
    }

    // Cross-tab submit lock via Web Locks API (avoids Web Storage completely)
    if (typeof navigator !== 'undefined' && navigator.locks?.request) {
      await navigator.locks.request(
        'diano:checkout-submit',
        { ifAvailable: true },
        async (lock) => {
          if (!lock) {
            const { notify } = await import('@/lib/notify');
            notify.info('Your order is already being placed in another tab.', {
              id: 'diano:checkout-tab-lock',
            });
            return;
          }
          await executeOrderSubmit(values);
        }
      );
      return;
    }

    await executeOrderSubmit(values);
  };

  const shippingOptions = useMemo(() => shippingQuery.data ?? [], [shippingQuery.data]);

  // Loading state
  if (cartLoading || (cartHasItems && !session && !sessionInitError && blockingIssues.length === 0)) {
    return (
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]" aria-label="Loading checkout">
        <div className="space-y-6">
          <Skeleton className="h-40 rounded-md" />
          <Skeleton className="h-56 rounded-md" />
          <Skeleton className="h-36 rounded-md" />
        </div>
        <Skeleton className="h-80 rounded-md" />
      </div>
    );
  }

  if (cartError || sessionInitError) {
    return (
      <QueryErrorState
        message={sessionInitError || UI_STRINGS.errors.genericErrorDescription}
        onRetry={() => {
          sessionBootstrappedRef.current = false;
          void refetchCart();
          void initSession();
        }}
      />
    );
  }

  // Empty cart: friendly state with link to /products (no crash, no redirect loop)
  if (!cartHasItems) {
    return (
      <div className="py-10">
        <EmptyState
          icon={<ShoppingBag className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />}
          title={UI_STRINGS.cart.emptyTitle}
          description="Add items to your bag before proceeding to checkout."
          action={
            <Link href="/products" className={buttonVariants({ variant: 'default' })}>
              {UI_STRINGS.cart.exploreProducts}
            </Link>
          }
        />
      </div>
    );
  }

  // Blocking stock / unavailable issues
  if (blockingIssues.length > 0) {
    return (
      <div className="mx-auto max-w-xl space-y-5 rounded-md border border-destructive/40 bg-destructive/5 p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" strokeWidth={1.75} aria-hidden="true" />
          <div className="space-y-2">
            <h2 className="font-heading text-xl font-medium text-foreground">
              Some items in your bag need attention
            </h2>
            <ul className="list-disc space-y-1 pl-4 text-sm text-destructive">
              {blockingIssues.map((issue, idx) => (
                <li key={`${issue.variantId}-${idx}`}>{issue.message}</li>
              ))}
            </ul>
          </div>
        </div>
        <Link href="/cart" className={buttonVariants({ variant: 'default', size: 'sm' })}>
          Return to Cart to Fix
        </Link>
      </div>
    );
  }

  if (!session) return null;

  const isRecalculating = updateDelivery.isPending || updatePayment.isPending;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      {/* Mobile summary collapsible at top */}
      <div className="lg:hidden">
        <CheckoutSummary
          session={session}
          isRecalculating={isRecalculating}
          appliedCouponCode={appliedCouponCode}
          onCouponApplied={(code, updated) => {
            setAppliedCouponCode(code);
            setSession(updated);
          }}
          onCouponRemoved={(updated) => {
            setAppliedCouponCode(null);
            setSession(updated);
          }}
        />
      </div>

      {/* Left Column: Checkout Form */}
      <div className="space-y-6">
        {/* Decision 1: compact sign-in link for guests */}
        {authStatus !== 'authenticated' ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface/60 px-4 py-3 text-sm">
            <span className="text-muted-foreground">Checking out as a guest.</span>
            <Link
              href="/login?returnTo=%2Fcheckout"
              className="font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
            >
              Have an account? Sign in
            </Link>
          </div>
        ) : null}

        <Form form={form} onSubmit={handleSubmitOrder} className="space-y-6">
          <FormError message={submitError ?? form.formError} />

          {/* 1. Contact Information */}
          <section className="space-y-4 rounded-md border border-border bg-card p-5 sm:p-6">
            <h2 className="font-heading text-2xl font-medium text-foreground">
              Contact Information
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput<CheckoutFormValues>
                name="name"
                label="Full Name"
                autoComplete="name"
                placeholder="Your full name"
                required
              />
              <FormInput<CheckoutFormValues>
                name="phone"
                label="Phone Number"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="017XXXXXXXX"
                required
              />
            </div>

            <FormInput<CheckoutFormValues>
              name="email"
              label="Email address (optional)"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
            />

            <FormCheckbox<CheckoutFormValues>
              name="consentForRecovery"
              label="Send me order updates and cart reminders if checkout is interrupted"
            />
          </section>

          {/* 2. Shipping Address */}
          <section className="space-y-4 rounded-md border border-border bg-card p-5 sm:p-6">
            <h2 className="font-heading text-2xl font-medium text-foreground">Shipping Address</h2>

            {authStatus === 'authenticated' && savedAddresses.length > 0 ? (
              <SavedAddressPicker
                addresses={savedAddresses}
                selectedId={effectiveSelectedAddressId}
                onSelect={handleSelectSavedAddress}
              />
            ) : null}

            <FormInput<CheckoutFormValues>
              name="address"
              label="Street Address"
              autoComplete="street-address"
              placeholder="House, road, apartment or building"
              required
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormInput<CheckoutFormValues>
                name="district"
                label="District"
                placeholder="e.g. Dhaka, Chattogram"
                required
              />
              <FormInput<CheckoutFormValues>
                name="area"
                label="Area / Thana"
                placeholder="e.g. Dhanmondi, Mirpur"
                required
              />
            </div>
          </section>

          {/* 3. Shipping Method */}
          <section className="space-y-4 rounded-md border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-2xl font-medium text-foreground">Shipping Method</h2>
              {watchedDistrict.trim() ? (
                <span className="text-xs text-muted-foreground">
                  Rates for {watchedDistrict.trim()}
                </span>
              ) : null}
            </div>

            {shippingQuery.isLoading ? (
              <div className="space-y-2.5">
                <Skeleton className="h-16 w-full rounded-md" />
                <Skeleton className="h-16 w-full rounded-md" />
              </div>
            ) : shippingQuery.isError ? (
              <QueryErrorState
                message="Could not load shipping methods. Please try again."
                onRetry={() => void shippingQuery.refetch()}
              />
            ) : shippingOptions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No shipping methods are available for this district right now.
              </p>
            ) : (
              <div role="radiogroup" aria-label="Shipping method" className="space-y-2.5">
                {shippingOptions.map((opt) => {
                  const selected = watchedDeliveryCode === opt.methodCode;
                  return (
                    <button
                      key={opt.methodId}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={updateDelivery.isPending}
                      onClick={() => void handleSelectDeliveryMethod(opt.methodCode)}
                      className={cn(
                        'flex w-full cursor-pointer items-center justify-between gap-4 rounded-md border p-4 text-left transition-colors disabled:opacity-60',
                        selected
                          ? 'border-primary bg-surface ring-1 ring-primary'
                          : 'border-border bg-card hover:border-foreground/50'
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <Truck
                          className="mt-0.5 h-4 w-4 shrink-0 text-foreground"
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-medium text-foreground">{opt.methodName}</p>
                          <p className="text-xs text-muted-foreground">
                            {opt.zoneName}
                            {opt.estimatedDays ? ` · ${opt.estimatedDays}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                        {opt.isFreeShipping ? 'Free' : formatBDT(opt.calculatedCharge)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {form.formState.errors.deliveryMethodCode?.message ? (
              <p role="alert" className="text-xs font-medium text-destructive dark:text-red-300">
                {String(form.formState.errors.deliveryMethodCode.message)}
              </p>
            ) : null}
          </section>

          {/* 4. Payment Method (COD + SSLCOMMERZ ONLY per Decision 4) */}
          <section className="space-y-4 rounded-md border border-border bg-card p-5 sm:p-6">
            <h2 className="font-heading text-2xl font-medium text-foreground">Payment Method</h2>

            <div role="radiogroup" aria-label="Payment method" className="space-y-2.5">
              <button
                type="button"
                role="radio"
                aria-checked={watchedPayment === 'COD'}
                onClick={() => void handleSelectPaymentProvider('COD')}
                className={cn(
                  'flex w-full cursor-pointer items-start gap-3 rounded-md border p-4 text-left transition-colors',
                  watchedPayment === 'COD'
                    ? 'border-primary bg-surface ring-1 ring-primary'
                    : 'border-border bg-card hover:border-foreground/50'
                )}
              >
                <Banknote
                  className="mt-0.5 h-4 w-4 shrink-0 text-foreground"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-medium text-foreground">Cash on Delivery (COD)</p>
                  <p className="text-xs text-muted-foreground">
                    Pay in cash when your order is delivered to your doorstep.
                  </p>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={watchedPayment === 'SSLCOMMERZ'}
                onClick={() => void handleSelectPaymentProvider('SSLCOMMERZ')}
                className={cn(
                  'flex w-full cursor-pointer items-start gap-3 rounded-md border p-4 text-left transition-colors',
                  watchedPayment === 'SSLCOMMERZ'
                    ? 'border-primary bg-surface ring-1 ring-primary'
                    : 'border-border bg-card hover:border-foreground/50'
                )}
              >
                <CreditCard
                  className="mt-0.5 h-4 w-4 shrink-0 text-foreground"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Online Payment (SSLCOMMERZ)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    You will be redirected to SSLCOMMERZ to pay securely via Visa, Mastercard,
                    bKash, or Nagad.
                  </p>
                </div>
              </button>
            </div>

            <FormTextarea<CheckoutFormValues>
              name="customerNotes"
              label="Delivery Notes (optional)"
              placeholder="Any delivery instructions (e.g. call before arrival)"
              maxLength={500}
            />
          </section>

          {isOffline ? (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-xs font-medium text-destructive dark:text-red-300"
            >
              {UI_STRINGS.errors.networkOffline}
            </div>
          ) : null}

          <SubmitButton
            size="lg"
            pending={isPlacing}
            disabled={isOffline || isRecalculating || isPlacing || blockingIssues.length > 0}
            pendingLabel={
              watchedPayment === 'SSLCOMMERZ'
                ? 'Redirecting to SSLCOMMERZ...'
                : 'Placing your order...'
            }
            className="w-full"
          >
            <Lock className="mr-2 h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>
              {watchedPayment === 'SSLCOMMERZ' ? 'Pay Now' : 'Place Order'} —{' '}
              {formatBDT(session.totals.grandTotal)}
            </span>
          </SubmitButton>
        </Form>
      </div>

      {/* Desktop sticky summary */}
      <div className="hidden lg:block">
        <CheckoutSummary
          session={session}
          isRecalculating={isRecalculating}
          appliedCouponCode={appliedCouponCode}
          onCouponApplied={(code, updated) => {
            setAppliedCouponCode(code);
            setSession(updated);
          }}
          onCouponRemoved={(updated) => {
            setAppliedCouponCode(null);
            setSession(updated);
          }}
        />
      </div>
    </div>
  );
}
