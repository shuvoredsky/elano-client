# DIANO Client — Reference UI Audit (`01-ui-audit.md`)

Audited against all 6 reference images in `diano-client/reference-images/` and verified strictly against `../diano-server/openapi.json` (`src/types/api.d.ts`, 219 `/api/v1` endpoints).

> **Brand Rule:** Reference screenshots use a fictional third-party luxury label ("ÉLANORA", USD `$`, Visa/PayPal/Apple Pay/Shop Pay). For **DIANO**, we adopt the **layout, warm editorial minimalist aesthetic, spacing rhythm, and typography hierarchy** ONLY — all branding comes from `GET /api/v1/public/site-config`, all prices are **BDT (`৳`) Decimal strings**, and payment methods are strictly **COD + SSLCOMMERZ**.

---

## 1. Image Inventory

| # | Filename | Page / Screen Shown | Viewport |
| --- | --- | --- | --- |
| 1 | `Modern Fashion For Every Moment.png` | Home Page (full-page scroll: utility bar, header, hero, circular categories, New Arrivals, dual editorial banners, testimonials, social gallery, newsletter, footer) | Desktop (~1440px) |
| 2 | `Elanora Tailored Linen Blazer Detail Page.png` | Product Detail Page (PDP: breadcrumbs, vertical thumbs + main gallery + zoom, title/rating/price/save badge, color swatches, size pills, qty stepper, Add to Cart + Buy Now, trust strip, 4 tabs, You Might Also Like carousel, fabric detail highlights) | Desktop (~1440px) |
| 3 | `ÉLANORA Elegant Beige Shopping Cart.png` | Shopping Cart Page (breadcrumbs, 3-item table with thumbnail/variant/price/qty/line-total/remove, Clear Cart, sticky Order Summary with subtotal/shipping/tax/total/CTA/coupon/trust icons, You May Also Like row, value-prop strip, footer) | Desktop (~1440px) |
| 4 | `ÉLANORA Checkout Experience.png` | Checkout Page (3-step progress indicator, Contact Info + newsletter opt-in, Shipping Address, Shipping Method radios, Payment Method radios, Place Order CTA, right-hand sticky Order Summary with Edit Cart + coupon + trust card) | Desktop (~1440px) |
| 5 | `ÉLANORA Login and Register Split Screen.png` | Auth Split-Screen (side-by-side preview of Login + Register: editorial portrait left, clean form right, email/password, Remember me, Forgot password, Terms checkbox, Google/Facebook OAuth buttons, 3 trust icons) | Desktop (~1440px, 2 screens combined) |
| 6 | `ÉLANORA Minimalist Wishlist Page.png` | Wishlist Page (breadcrumbs, header with count + Share Wishlist + Clear All, 5-column wishlist cards with remove `×`, rating, price/discount, inline color swatches, inline size select, Add to Cart button, You May Also Like row, value strip, footer) | Desktop (~1440px) |

---

## 2. Distinct Pages Implied by Images (+ Required Backend-Supported Pages)

**Directly shown in reference images (7 screens):**
1. **Home** (`/`) — `Modern Fashion For Every Moment.png`
2. **Product Detail (PDP)** (`/products/[slug]`) — `Elanora Tailored Linen Blazer Detail Page.png`
3. **Shopping Cart** (`/cart`) — `ÉLANORA Elegant Beige Shopping Cart.png`
4. **Checkout** (`/checkout`) — `ÉLANORA Checkout Experience.png`
5. **Login** (`/login`) — `ÉLANORA Login and Register Split Screen.png` (left)
6. **Register** (`/register`) — `ÉLANORA Login and Register Split Screen.png` (right)
7. **Wishlist** (`/account/wishlist`) — `ÉLANORA Minimalist Wishlist Page.png`

**Implied by navigation links & required by DIANO backend (no mockup image provided — will follow the exact same editorial beige/espresso design system):**
- **Category Listing & Filters** (`/categories/[...slug]`) & **Search** (`/search?q=`) & **Curated Section** (`/sections/[slug]`)
- **Forgot / Reset Password & Verify Email** (`/forgot-password`, `/reset-password`, `/verify-email`)
- **Public Track Order** (`/track-order`) — linked in top utility bar & footer
- **Payment Result** (`/payment/result`) & **Order Confirmation** (`/order/confirmation`) — step 3 of checkout progress bar
- **Customer Account** (`/account`, `/account/profile`, `/account/addresses`, `/account/orders`, `/account/orders/[id]`, `/account/returns`)
- **CMS Pages & Contact** (`/pages/[slug]`, `/contact`) — linked in footer (Help Center, Terms, Privacy, Returns, About)

---

## 3. Section-by-Section Breakdown & Backend Endpoint Mapping

### Page 1: Global Shell (Header + Utility Bar + Footer)
| UI Section | Backend Endpoint (`openapi.json`) | Notes |
| --- | --- | --- |
| Top announcement / utility bar (`Free Shipping...`, `Track Order`, `Help Center`) | `GET /api/v1/public/banners?placement=ANNOUNCEMENT_BAR` + static route links (`/track-order`, `/contact`) | Dismissible banner when active; utility links stay accessible. |
| Brand wordmark / logo | `GET /api/v1/public/site-config` | Uses `siteName` / `logoUrl` (fallback editorial serif wordmark `DIANO`). |
| Primary nav (`New In`, `Shop v`, `Collections v`, category links) | `GET /api/v1/categories` (nested tree) + `GET /api/v1/public/sections` | Unlimited-depth mega-menu on desktop; slide-out Sheet on mobile. |
| Right utility icons (Search, Account, Cart + count badge) | Search submits to `/search?q=`; Account menu from auth store; Cart count from `GET /api/v1/cart` | Wishlist icon also accessible via Account menu / mobile nav. |
| Footer (brand tagline, social icons, 4 link columns, copyright) | `GET /api/v1/public/site-config` (brand/contact/socials) + `GET /api/v1/categories` + `GET /api/v1/public/pages` (CMS slugs) | Payment badge strip shows **COD & SSLCOMMERZ** only (never Visa/PayPal/Apple Pay/Shop Pay unless represented as SSLCOMMERZ). |

### Page 2: Home (`/`)
| UI Section | Backend Endpoint | Notes |
| --- | --- | --- |
| Full-bleed editorial Hero banner (headline, subtitle, primary + secondary CTA, model photo) | `GET /api/v1/public/banners?placement=HOME_HERO` | Slide 0 uses `priority` + `fetchPriority="high"` (LCP). |
| Circular Category Icon Strip (7 circular thumbnails + labels) | `GET /api/v1/categories` | Top-level categories; uses real category `imageUrl` or warm monogram fallback. |
| Curated Product Rows (`New Arrivals` split editorial header + 4–5 product cards + `Shop All`) | `GET /api/v1/public/sections` (ordered by `displayOrder` ASC) + `GET /api/v1/public/sections/:slug/products` + `GET /api/v1/products/featured` | Empty sections skipped. Active `GET /api/v1/flash-sales` strip renders when live. |
| Dual Side-by-Side Promo Banners (`Summer Essentials` / `Accessory Edit`) | `GET /api/v1/public/banners?placement=HOME_SECONDARY` | Renders 2-up editorial banner grid when 2+ secondary banners exist. |
| "What Our Customers Say" testimonials carousel | **GAP** (no store-wide testimonials endpoint) | See Gap Table below (recommend **omit**). |
| "Follow Us @..." Instagram 7-photo grid | **GAP** (no social feed endpoint) | See Gap Table below (recommend **omit**). |
| "Join ..." Newsletter signup bar | **GAP** (no newsletter endpoint) | See Gap Table below (recommend **omit**). |

### Page 3: Product Detail (`/products/[slug]`)
| UI Section | Backend Endpoint | Notes |
| --- | --- | --- |
| Breadcrumbs (`Home > Category > Product`) | `GET /api/v1/products/:slug` + cached `GET /api/v1/categories` | Includes safe `BreadcrumbList` JSON-LD. |
| Vertical thumbnail rail + main portrait image + wishlist heart + zoom button | `GET /api/v1/products/:slug` (`images[]`) | Video play thumbnail in mockup is a **GAP** unless video URL exists; image zoom lightbox lazy-loaded. |
| New Arrival pill, Serif Title, Star Rating + review count, BDT Price + Compare-at + Save % badge | `GET /api/v1/products/:slug` + `GET /api/v1/products/:slug/reviews` | Decimal-string pricing only (`৳`); discount % via BigInt/string math. |
| Variant Selectors (Color swatches + Size pills) + Qty Stepper + `Add to Cart` + `Buy Now` | `GET /api/v1/products/:slug` (`variants[]` attributes) + `POST /api/v1/cart/items` | `Buy Now` adds item & navigates to `/checkout`. Size Guide link is a **GAP** unless CMS page exists. |
| 3-column Trust Strip (Shipping / Returns / Secure Payment) | Static storefront policy summary (aligned with `site-config` / COD + SSLCOMMERZ) | No fabricated legal guarantees (e.g., avoid hardcoded "$99" or "30 days" unless configured). |
| Tabs (`Details`, `Specifications`, `Reviews`, `Shipping & Returns`) | `product.description` (DOMPurify), `product.specifications`, `GET/POST /api/v1/products/:slug/reviews` | Replace mockup's hardcoded `Size & Fit` / `Material & Care` tabs with real backend tabs (`Details`, `Specifications`, `Reviews`). |
| "You Might Also Like" 5-card carousel | `GET /api/v1/products/:slug/related` | Lazy-loaded below the fold. |
| "The Details That Matter" 4-circle fabric callouts | **GAP** (no structured highlight-images DTO on product) | Recommend **omit** unless authored inside `product.description` HTML. |

### Page 4: Shopping Cart (`/cart`)
| UI Section | Backend Endpoint | Notes |
| --- | --- | --- |
| Cart line table (thumbnail, title, variant attributes, unit price, qty stepper, line total, remove `×`, Clear Cart) | `GET /api/v1/cart`, `PATCH /api/v1/cart/items/:variantId`, `DELETE /api/v1/cart/items/:variantId`, `DELETE /api/v1/cart`, `POST /api/v1/cart/validate` | Server-provided unit price & line totals only; displays stock/price validation warnings. |
| Order Summary card (`Subtotal`, `Shipping`, `Total`, `Proceed to Checkout`) | `GET /api/v1/cart` (`totals`) | **Important:** Mockup shows coupon input & estimated tax on Cart, but backend coupons live on **Checkout Session** (`POST /checkout/sessions/:id/coupon`) and shipping is calculated at Checkout — show "Calculated at checkout" on `/cart` and keep coupon entry on `/checkout`. |
| "You May Also Like" 5-card row | `GET /api/v1/products/featured` | Lazy-loaded below fold. |

### Page 5: Checkout (`/checkout`)
| UI Section | Backend Endpoint | Notes |
| --- | --- | --- |
| 3-step indicator (`1 Information` → `2 Payment` → `3 Confirmation`) | Local step state + `/checkout` → `/payment/result` → `/order/confirmation` | Visual progress bar matching reference. |
| Contact Information (Email, opt-in checkbox) | `PATCH /api/v1/checkout/sessions/:id/customer-info` + `POST .../events` | Opt-in checkbox strictly for **abandoned checkout recovery** (default OFF), NOT marketing newsletter. |
| Shipping Address (Name, Address, District, Area, Phone) | `PATCH /api/v1/checkout/sessions/:id/shipping-info` + `GET /api/v1/customers/me/addresses` (logged-in prefill) | Mockup shows `City` dropdown (`Dhaka`) & `Country` dropdown (`Bangladesh`) + `Postal Code`. Backend validates free-text `district` & `area` (2–100 chars) and BD phone. |
| Shipping Method radios (Standard / Express + charge) | `GET /api/v1/shipping/methods` + `PATCH /api/v1/checkout/sessions/:id/delivery-method` | Server charges only (Decimal strings). |
| Payment Method radios + `Place Order` CTA | `PATCH /api/v1/checkout/sessions/:id/payment-method`, `POST /api/v1/orders` (`Idempotency-Key`), `POST /api/v1/payments/initiate` | **Critical Gap:** Mockup shows inline Credit Card inputs, bKash/Nagad/Rocket direct radio, and PayPal. Backend supports **COD** and **SSLCOMMERZ** (hosted gateway handles Card/bKash/Nagad/Rocket safely off-site). Never render raw card inputs! |
| Sticky Order Summary (`Edit Cart`, items, Subtotal/Shipping/Discount/Total, Coupon Apply) | `GET /api/v1/checkout/sessions/:id`, `POST/DELETE /api/v1/checkout/sessions/:id/coupon` | 100% server-calculated totals. |

### Page 6: Login & Register (`/login`, `/register`)
| UI Section | Backend Endpoint | Notes |
| --- | --- | --- |
| Split-screen layout (editorial image left, form right, brand header + toggle link) | `POST /api/auth/login`, `POST /api/auth/register` (via Next.js BFF) | Left editorial image from hero banner or static DIANO asset. |
| Login fields (Email, Password + toggle, Remember me, Forgot password?) | `POST /api/auth/login`, link to `/forgot-password` | Refresh token stored strictly in HttpOnly cookie (`Path=/api/auth`). |
| Register fields (Full Name, Email, Password, Confirm Password, optional BD Phone, Terms checkbox) | `POST /api/auth/register` | Links to CMS `/pages/terms` and `/pages/privacy-policy`. |
| `Continue with Google` / `Continue with Facebook` OAuth buttons | **GAP** (no OAuth endpoints in `openapi.json`) | See Gap Table (recommend **omit**). |

### Page 7: Wishlist (`/account/wishlist`)
| UI Section | Backend Endpoint | Notes |
| --- | --- | --- |
| Header (`My Wishlist (N Items)`, `Share Wishlist`, `Clear All`) | `GET /api/v1/wishlist/items` | `Share Wishlist` & `Clear All` are **GAPs** (backend only has single-item `DELETE /wishlist/items/:variantId`). |
| 5-column Wishlist Product Cards (remove `×`, image, title, rating, price/discount, `Add to Cart`) | `GET /api/v1/wishlist/items`, `DELETE /api/v1/wishlist/items/:variantId`, `POST /api/v1/wishlist/items/:variantId/move-to-cart` | Mockup shows inline color/size variant switcher per wishlist card, whereas backend wishlist already stores a specific `variantId` — display the saved variant badge cleanly + `Move to Cart`. |
| "You May Also Like" 5-card row | `GET /api/v1/products/featured` | Lazy-loaded below fold. |

---

## 4. Backend Gap Table & Recommendations

| # | UI Element in Reference Images | Why It's a Gap (`openapi.json`) | Recommendation |
| --- | --- | --- | --- |
| 1 | **Google & Facebook OAuth Buttons** (Login/Register) | No `/auth/oauth/*` endpoints exist in `diano-server`. | **(a) Omit** until backend adds OAuth. |
| 2 | **Phone-only Login / SMS OTP** | `User.email` is required; OTP service is email-only. | **(b) Feature-flag OFF** (keep email+password live). |
| 3 | **Inline Credit Card Form / Direct bKash / PayPal** (Checkout) | Backend supports **SSLCOMMERZ** (hosted redirect covering Cards/bKash/Nagad/Rocket) and **COD** only. | **(a) Omit raw card/PayPal inputs**; show **Online Payment (SSLCOMMERZ — Card / bKash / Nagad)** + **Cash on Delivery**. |
| 4 | **Customer Testimonials Carousel** (Home) | Only per-product reviews exist; no store-wide testimonials endpoint. | **(a) Omit** section cleanly. |
| 5 | **"Follow Us @..." Social Photo Grid** (Home) | No Instagram/social feed endpoint in backend. | **(a) Omit** (keep social links in Footer from `site-config`). |
| 6 | **Newsletter Signup Bar** (Home) | No `/newsletter` or `/subscribers` endpoint. | **(a) Omit** (do not render a fake form). |
| 7 | **Coupon Input on `/cart` Page** | Coupons apply to Checkout Sessions (`POST /checkout/sessions/:id/coupon`), not Cart. | **(a) Omit on `/cart`**; keep full coupon apply/remove UI on `/checkout` (and show hint "Have a coupon? Apply at checkout"). |
| 8 | **"The Details That Matter" 4-Circle Fabric Highlights & Product Video** (PDP) | `PublicProductDto` has `images[]`, `description`, `specifications` — no separate fabric-callout array or video field. | **(a) Omit** unless authored in `description` HTML. |
| 9 | **Dynamic BD District/City Dropdown** (Checkout) | No `GET /shipping/zones` public districts list (`shippingInfoSchema` accepts free-text `district` & `area`). | **Use validated free-text inputs** (or optional static 64-district datalist suggestion while still allowing free text). |
| 10 | **Share Wishlist & Clear All Wishlist** (Wishlist) | No public wishlist share token or bulk `DELETE /wishlist` endpoint. | **(a) Omit** Share Wishlist; either omit Clear All or omit until backend adds bulk delete. |
| 11 | **Search Autocomplete Dropdown** (Header) | No `/products/suggestions` endpoint. | **Submit directly to `/search?q=`** (debounced search page). |
| 12 | **Static Marketing Claims** ("Free Shipping Over $99", "30 Days Returns", Visa/Apple Pay/Shop Pay logos) | Not backed by store policy config; wrong currency & gateways for BD. | **Replace with real DIANO / BD copy** (COD + SSLCOMMERZ, BDT `৳`, real CMS links). |

---

## 5. Design Observations (Visual DNA for `src/styles/theme.css`)

- **Color Palette (Warm Luxury Editorial Minimalism — Hex Estimates):**
  - Page Canvas / Background: `#FAF8F5` (warm alabaster / ivory)
  - Soft Secondary Surface (announcement bar, newsletter, trust strip, table headers): `#F1ECE4` / `#EAE3D8` (warm sand / beige)
  - Card Surface: `#FFFFFF` or `#FCFAF7` with delicate `1px` hairline border `#E5DDD2`
  - Primary Ink / CTA Button Fill: `#26211D` (deep espresso charcoal), hover `#3B332D`, text on primary `#FAF8F5`
  - Secondary / Muted Text: `#6E655C` (warm taupe-gray)
  - Warm Accent / Discount Pill Fill: `#E7DDD0` with `#4A3F35` text; Star ratings `#26211D` or warm bronze `#8C6D46`
  - Destructive / Error: `#B42318` (muted crimson)
  - **Dark Mode Presence:** Reference images are **Light Mode only**. We will craft a deliberate, WCAG-AA verified **Warm Dark Mode** (`#161412` deep espresso-charcoal canvas, `#211D1A` elevated cards, `#F5F0E8` ivory text, `#D8C7B2` warm champagne-sand primary accents) toggled via `next-themes`.
- **Typography Feel:**
  - **Display / Headings:** High-contrast editorial Serif (`Cormorant Garamond` or `Playfair Display`) for brand wordmark, hero headline, page titles, and section headings.
  - **Body / UI / Prices:** Clean humanist Sans (`Plus Jakarta Sans` or `DM Sans`) paired with **`Hind Siliguri`** for crisp Bangla + English rendering (`tabular-nums` on all prices).
- **Geometry & Depth:**
  - Subtle, refined radii: `4px` (`rounded`) on primary buttons/badges/inputs, `8px` (`rounded-lg`) on cards/containers, `9999px` (`rounded-full`) on circular category thumbnails, color swatches, and carousel arrows.
  - Ultra-light elevation: mostly flat with `1px solid #E5DDD2` borders; soft diffused shadows only on popovers/drawers/modals.
- **Spacing Rhythm:** Generous editorial breathing room (`py-12` to `py-20` between homepage bands, `gap-6` to `gap-8` on product grids, max container `max-w-7xl`).
- **Iconography:** Thin-stroke (`strokeWidth={1.5}`) `lucide-react` outline icons matching the delicate fashion aesthetic.

---

## 6. Responsive Observations & Assumptions

- All 6 reference images are **Desktop (~1440px)**; **zero mobile mockups** were provided.
- **Planned Mobile-First Adaptations (360px–768px):**
  - **Header:** Single-row compact bar (Hamburger menu trigger left, `DIANO` wordmark center, Search + Cart badge right); full category tree moves into a slide-over `Sheet` drawer; optional sticky mobile bottom bar (`Home`, `Shop`, `Search`, `Wishlist`, `Account`) with `>= 44px` tap targets.
  - **Home Hero:** Stacked editorial layout (image top or subtle dark gradient scrim over full-bleed portrait, headline + CTAs below) with zero horizontal overflow.
  - **Category Strip:** Horizontal scroll with CSS scroll-snap (`snap-x`) showing ~3.5 circles on 360px phones; 7-column centered row on desktop.
  - **Product Grids & Carousels:** `2 columns` on mobile (`360px`), `3 columns` on tablet (`768px`), `4–5 columns` on desktop (`1280px+`).
  - **PDP:** Stacked gallery (main image + horizontal thumbnail strip below) → purchase panel → accordion/scrollable tabs; sticky mobile "Add to Cart" bar.
  - **Cart & Checkout:** 2-column desktop (`8/4` split) collapses to 1-column mobile with collapsible Order Summary at top and sticky checkout/place-order CTA at bottom. Cart table transforms into compact stacked cards on `< 768px`.
  - **Auth Split Screen:** Hides the left editorial portrait on `< 1024px` so the Login/Register form is immediately above the fold on mobile.

---

## 7. Reusable Component List

1. `ProductCard` (portrait `3:4` image, top-right wishlist heart, title, BDT `MoneyText` + compare-at + save badge, optional rating, optional quick-action)
2. `MoneyText` & `PriceBlock` (Decimal-string `৳` formatter, `tabular-nums`, compare-at strikethrough, discount `%` pill)
3. `RatingStars` (accessible star display + review count)
4. `QuantityStepper` (`-` / value / `+` with stock cap & `44px` mobile targets)
5. `SectionHeader` (editorial serif title + optional subtitle + `View All ->` link)
6. `Breadcrumbs` (nav trail + escaped `BreadcrumbList` JSON-LD)
7. `ProductCarousel` (Embla touch carousel + subtle circular prev/next arrows)
8. `TrustStrip` (3–4 icon + title + subtitle trust items)
9. `VariantSelector` (circular color swatches with active ring + rectangular size pills + disabled OOS states)
10. `EmptyState`, `ErrorState` (with Retry), `SectionBoundary` (`Suspense` + `ErrorBoundary`), and dimension-matched `Skeletons` (`CLS ~ 0`)

---

## 8. Lazy-Loading Candidates (`next/dynamic` / Below-Fold)

1. `embla-carousel-react` carousels (Home secondary carousels, PDP "You Might Also Like", Cart/Wishlist recommendations)
2. Desktop Mega-Menu dropdown panel & Mobile Category `Sheet` drawer (mount on first open)
3. Mini-Cart slide-over `Sheet` drawer (mount on first open)
4. PDP Image Lightbox / Zoom modal (mount on click)
5. Search modal / mobile filter `Sheet` (mount on click)
6. `socket.io-client` realtime hook (authenticated `/account/orders*` pages ONLY — never in public bundle)
7. `@tanstack/react-query-devtools` (dev-only dynamic import — zero bytes in production)
8. `framer-motion` wrapped in `LazyMotion` (`domAnimation` feature set) with `reducedMotion="user"`
