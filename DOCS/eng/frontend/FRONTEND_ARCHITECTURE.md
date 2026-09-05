# FRONTEND_ARCHITECTURE

This document explains the runtime structure, routing, state ownership, API boundaries, and extension rules for `web-frontend`.

## Overall Structure

The frontend is a React + TypeScript + Vite single-page application.

```text
src
|-- components          Shared UI components
|-- i18n                User-facing messages
|-- features            Feature-level state and flow hooks
|-- lib/api             Backend API clients
|-- pages               Route-level screens
|-- utils               Pure utilities such as formatting
|-- AppRoutes.tsx       React Router route table
|-- routes.ts           Page-to-path mapping helpers
|-- App.tsx             App composition, global toast/modal wiring
|-- App.css             Minimal global utilities
|-- App.module.css      App-owned styles
|-- index.css           Reset, CSS variables, global base styles
`-- types.ts            Shared app types
```

## App Entry

`src/main.tsx` mounts the React app into `#root` and wraps it in `BrowserRouter`. If app-level providers are introduced later, place them either here or at the top of `App.tsx`.

There is currently no global state management library. Cross-screen flows such as auth and chart search live in hooks under `src/features/*`, while `App.tsx` focuses on app composition and global toast/modal wiring.

## Routing

The app uses `react-router-dom` with `BrowserRouter`, `Routes`, `Route`, `Link`, `NavLink`, `useLocation`, and `useNavigate`.

Routing is defined in:

- `Page` in `src/types.ts`
- `pageFromPath()` in `src/routes.ts`
- `pathFromPage()` in `src/routes.ts`
- The `<Routes>` table in `src/AppRoutes.tsx`

Current major paths:

```text
/                      home
/workspace             workspace
/admin                 admin
/admin/batch/binance   adminBinanceBatch
/account               account
/auth/callback         authCallback
/charts                marketChart
/pricing               pricing
/legal                 legal
/terms                 terms
/privacy               privacy
/refund-policy         refundPolicy
```

When adding a new screen, update `Page`, `src/routes.ts`, and `src/AppRoutes.tsx` together. Internal navigation in shared UI should prefer React Router `Link` or `NavLink`.

## SPA Server Fallback

Users must be able to visit or refresh frontend paths such as `/terms` and `/account` directly.

The production server or Nginx should return `index.html` for frontend paths that do not map to static files.

Example:

```nginx
try_files $uri $uri/ /index.html;
```

Backend API paths such as `/api/...` should not be handled by the SPA fallback.

## State Ownership

Current state ownership:

- `App.tsx`: locale, toast message, global modal composition, router/analytics wiring
- `src/features/auth/useAuthFlow.ts`: authenticated user, auth callback handling, logout, identity verification prompt state
- `src/features/search/useChartAttachment.ts`: upload validation, preview URL, image attachment readiness
- `src/features/search/useChartSearchFlow.ts`: chat thread/message state and thread title updates, search preferences, assistant search SSE updates, request polling fallback
- `src/features/market/useMarketCandles.ts`: `/charts` latest-N or exact-range candle loading, shortage-based older/newer lazy loading, active-series cache composition, stale response protection
- `src/features/market/marketCandleCache.ts`: selection and bounds for the current symbol/timeframe in-memory cache of candles evicted from the display window
- `src/pages/AccountProfileForm.tsx`: profile form and server-error state
- `src/pages/AccountCommunityActivity.tsx`: account community tabs, page, and request state

Rules:

- Cross-screen flows should live in feature hooks or feature modules.
- State used only by one screen belongs in that page component.
- If backend response caching and revalidation become important, consider React Query or a similar tool.
- Long flows such as payments and identity verification should live under `src/features/{feature}`.

## API Boundary

API calls live in domain files under `src/lib/api`.

Current files:

- `auth.ts`: login URL, current user, logout, temporary identity verification start
- `marketData.ts`: market catalog, latest-candle, and exact-range candle queries for `/charts`
- `chat.ts`: workspace chat thread queries/title updates, messages, multipart image search requests, attachment URLs

Planned files:

- `identity.ts`: PortOne identity verification prepare/complete
- `payment.ts` or `billing.ts`: token products, payment prepare/complete, payment history
- `credit.ts` or `token.ts`: token ledger and token usage/grant history

Rules:

- Do not call `fetch` directly from UI components.
- Define request and response types in the API file.
- API files should not know about display copy or UI state.
- When backend contracts change, update the API file and types first, then update pages.

## Page Responsibilities

### `HomePage`

- Landing screen
- Chart image upload
- Clean-source chart guidance below the upload controls
- Start analysis
- Business footer

### `WorkspacePage`

- Backend chat thread list
- Thread rename plus outside-click/`Escape` menu dismissal
- Original uploaded filenames for USER image attachments
- Current image input through the composer `+` button, drag-and-drop, or clipboard paste into the input
- Prompt input
- Search preference controls
- Empty-session beta, image-quality, preference, and supported-market guidance
- Preference overlay anchored above the composer without consuming timeline space
- USER and ASSISTANT message timeline
- Assistant result rendering through `WorkspaceSearchResults`

### `AccountPage`

- Logged-out state
- Read-only name/email and editable nickname/phone fields
- Profile API updates and global authenticated-user replacement
- Country-code selection and keyboard interaction through `AccountCountryCallingCodeDropdown`
- Country-aware validation and E.164 normalization through `accountPhoneNumber` and `libphonenumber-js`
- Server-paginated community activity through `AccountCommunityActivity`
- Currently unavailable treatment for identity verification, token balance, payment information, and payment history

Profile, calling-code input, and community activity own separate components and CSS Modules. Unavailable panels do not issue their related API requests.

### `MarketChartPage`

- Market catalog loading
- Asset class, exchange, instrument type, symbol, and timeframe controls through `MarketChartControls`
- Catalog selection through `useMarketCatalogSelection` and searchable-symbol interaction through `useMarketSymbolCombobox`
- Indicator preference persistence and setting-derived candle warmup through `useMarketChartPreferences`
- Latest available N-candle loading for normal entry and exact URL range loading for search-result entry
- Candle chart rendering through the market data API
- OHLCV-based trend, momentum, volatility, and volume indicator selection through `MarketIndicatorToolbar`
- Selected-listing and candle summary presentation through `MarketChartMetrics`
- Shortage-based past/future candle lazy loading, a 5,000-candle display window and active-series cache, non-blocking errors, and retry through `useMarketCandles`
- See `../market-data/CHART_INDICATOR_POLICY.md` for the detailed indicator contract

### `PricingPage`

- Pricing and token top-up information
- Product/benefit structure before payment integration is finalized

### `LegalPage`

- Terms of service
- Privacy policy
- Refund policy
- Handles `/terms`, `/privacy`, and `/refund-policy` with one shared screen

## Shared Component Responsibilities

- `AppHeader`: brand and product-stage badge, role-aware navigation, login/logout, locale switcher
- `BusinessFooter`: business information, legal/policy links, support link
- `MarketCandlestickChart`: Lightweight Charts lifecycle, shortage callbacks, viewport-anchor restoration, and DOM/RAF tooltip and overlay interaction
- `marketChartRenderer`: typed data application, appearance, and pane assignment for active and visible candle/indicator series
- `PhoneVerificationPromptModal`: post-login identity verification prompt controlled by `VITE_PHONE_VERIFICATION_PROMPT_ENABLED`; disabled by default
- `ToastViewport`: global toast display
- `Summary`: analysis summary and metric display

Shared components should not know page-specific business flows. Pass behavior through props.

## Extension Direction

Recommended shape when the next features grow:

```text
src/features
|-- identity
|   |-- identityApi.ts
|   |-- useIdentityVerification.ts
|   `-- IdentityRedirectPage.tsx
|-- payment
|   |-- paymentApi.ts
|   |-- TokenProductSelector.tsx
|   `-- PaymentRedirectPage.tsx
`-- token
    |-- tokenApi.ts
    `-- TokenLedger.tsx
```

The `features` directory currently contains auth and chart search flow hooks. Larger flows such as payment, identity redirect handling, and token ledger screens should grow within the same boundary.

When route pages become too large, split page-owned helpers without moving route ownership. Current examples are `src/pages/WorkspaceSearchResults.tsx` for workspace result rendering, `src/pages/MarketChartControls.tsx` for chart controls, and `src/pages/AccountProfileForm.tsx` plus `src/pages/AccountCommunityActivity.tsx` for account features.

## Pre-Work Checklist

- For a new screen, did you update `Page`, `src/routes.ts`, and `src/AppRoutes.tsx`?
- For a new API, did you add typed functions under `src/lib/api`?
- For new styles, did you create a neighboring `*.module.css` file?
- For user-facing copy, should it go into i18n?
- For direct URL access, does the deployment fallback support the route?

## Admin Batch Boundary

`AdminBinanceBatchPage` composes daily/monthly batch screens within the existing ADMIN access control. Hooks under `features/adminBatch` own request history, execution, and recovery-task server state; execution type, form values, and expanded detail remain local UI state. `lib/api/adminBatch.ts` separates daily/monthly creation endpoints from shared queries, with period-aware types and parsers. Monthly progress inspection starts on demand and refreshes explicitly without polling.
