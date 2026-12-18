# DIANO Client — Standing Engineering Rules (A–F)

These rules apply to every task and pull request in `diano-client`.

## A. TOASTS
Every user-initiated action must give feedback via Sonner: success and failure (add to cart, remove, wishlist add/remove, login, logout, register, save profile, address CRUD, apply/remove coupon, place order, cancel order, submit review, etc.). Passive page loads do NOT toast; they use skeletons/inline error states. Use one helper `notify` (`success` / `error` / `info` / `promise`) so wording and duration are consistent. Messages come from `src/lib/i18n/strings.ts`. Never show raw stack traces, status codes or backend internals to users. Do not stack duplicate toasts (use toast ids).

## B. FORMS
React Hook Form + Zod (`zodResolver`) for EVERY form. Required behavior:
- Validate on blur first, then on change after the first error (`mode: "onTouched"`, `reValidateMode: "onChange"`).
- On failed submit, focus the FIRST invalid field automatically (`shouldFocusError: true`) and scroll it into view.
- Inline error message under the field, linked with `aria-describedby`, field has `aria-invalid`, error text uses `role="alert"` or an `aria-live` region. Required fields are marked. Correct `autocomplete`, `inputmode`, `type` attributes (e.g. `inputmode="tel"` for phone).
- Submit button disabled + spinner while pending; double-submit impossible; Enter key submits.
- Backend validation errors (field-level) are mapped back onto the matching fields with `setError` and focus goes to the first one; non-field errors show as a form-level alert + toast.
- Zod schemas live next to the feature, infer TS types with `z.infer`, mirror backend constraints (read them from `openapi.json` / server validators). BD phone uses `/^(?:\+8801|01)[3-9]\d{8}$/`.

## C. TYPE SAFETY
No `any`, no unchecked `as` casts on API data. API responses used in UI must be typed from `src/types/api.d.ts` and, for anything shown to the user from untrusted shapes, parsed/narrowed (Zod `safeParse` at the boundary where the real shape differs from the OpenAPI type). Report where OpenAPI and real responses differ.

## D. ERROR HANDLING (Global + Local)
- Central `ApiError` -> user message mapper (`src/lib/errors/`): network offline/timeout, 400/422 validation (with field errors), 401 (session expired, redirect to login with `returnTo`), 403, 404, 409 (e.g. stock/idempotency), 429 (rate limit with retry hint), 5xx (generic, friendly).
- React Query: global `QueryCache`/`MutationCache` `onError` handlers that toast for mutations by default; queries show inline error UI with a Retry button. Allow opting out per call via `meta: { silent: true }`.
- Error boundaries: `global-error.tsx`, route-level `error.tsx`, and reusable `<ErrorBoundary>` / `<QueryErrorState>` for client islands so one broken widget never kills a page.
- Offline banner/toast when the browser goes offline, and recovery toast when back online.
- Log errors in one place (`reportError()` stub that `console.error`s in dev and is easy to wire to Sentry later). No PII in logs.

## E. PERFORMANCE
Keep JS light; below-the-fold and heavy widgets via `next/dynamic`; images with correct `sizes`, `priority` only for the LCP image; no layout shift (reserve aspect ratios). Default to Server Components; justify every client island.

## F. GIT WORKFLOW
Remote `https://github.com/shuvoredsky/elano-client`, branch `main`. Run `git remote -v` + `git status` first. After EACH section: `typecheck` + `lint` + relevant tests -> `git add` only that section's files -> Conventional Commit -> `git push origin main` -> record hash. Never commit `.env.local`/secrets/`.next`/`node_modules`. No force-push. If a push fails, STOP and show the exact error.
