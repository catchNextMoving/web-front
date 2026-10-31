# FRONTEND_ARCHITECTURE

This document explains the runtime structure, routing, state ownership, API boundaries, and extension rules for `web-frontend`.

## Overall Structure

This React + TypeScript + Vite SPA groups code by product ownership, with internal layers only where needed. A domain owns its pages, UI, state, API contracts, and messages together.

```text
src/
  app/                     App, AppRoutes, routes, i18n assembly
  modules/
    account/               Profile and community activity
    admin/                 Admin pages and batch/{api,model,components}
    auth/                  Current user and login/logout flows
    community/             Boards, posts, comments, rich text
    home/                  Upload landing and historical stories
    identity/              Identity verification
    legal/                 Legal pages
    market/                Market data, indicators, chart rendering
    payment/               Pricing, payment, subscription flows
    search/                Image input, search contracts, realtime transport
    shell/                 Product header and business footer
    workspace/             Chat history and search orchestration
  shared/
    api/                   HTTP, CSRF, session-expiration signals
    config/                Runtime configuration
    i18n/                  Translation contracts and common messages
    lib/                   Analytics and generic formatting
    ui/                    Generic toast UI
    types.ts               Shared navigation/event contracts
  main.tsx                 React entry point
  index.css                Global reset and tokens

scripts/{domain}/          Domain contract and UI tests
scripts/common/            Architecture and generic UI checks
scripts/api/               HTTP/CSRF checks
```

Payment lives in `modules/payment/pages`, `model`, `api`, and `messages.ts`. Large domains may have cohesive submodules; small domains do not need every layer. Product-aware headers and footers belong to `shell`; generic toast and transport infrastructure belong to `shared`. Charts remain market-owned even when several screens use them.

## Dependencies and Public Boundaries

- App composes domains through focused public entries. Cross-domain imports use `api.ts`, `model.ts`, `hooks.ts`, `ui.ts`, or `messages.ts`.
- Only `AppRoutes.tsx` directly imports individual `pages/*Page.tsx` entries. Keep existing per-page lazy imports rather than an export file that eagerly loads every page.
- Modules never import app. Shared never imports app or modules, even for types. Runtime domain dependencies remain acyclic. Internal code imports implementation files instead of its own public entry.
- `npm run test:architecture` checks these boundaries and import resolution and runs through GitHub's `test:ci`. Tests may inspect their subject's internals.
- `app/i18n.ts` merges all locale catalogues and registers the complete message key union through the `MessageCatalog` interface in `shared/i18n/schema.ts`. This preserves key checking without shared importing app code.

## App Entry

`src/main.tsx` mounts the React app into `#root` and wraps it in `BrowserRouter`. If app-level providers are introduced later, place them either here or at the top of `App.tsx`.

There is currently no global state management library. Cross-screen flows such as auth and chart search live in hooks under `src/modules/*`, while `App.tsx` focuses on app composition and global toast/modal wiring.

## Routing

The app uses `react-router-dom` with `BrowserRouter`, `Routes`, `Route`, `Link`, `NavLink`, `useLocation`, and `useNavigate`.

Routing is defined in:

- `Page` in `src/shared/types.ts`
- `pageFromPath()` in `src/app/routes.ts`
- `pathFromPage()` in `src/app/routes.ts`
- The `<Routes>` table in `src/app/AppRoutes.tsx`

Current major paths:

```text
/                      home (public chart-search landing)
/chart-search          redirects to /
/trading-journal       tradingJournal (working journal)
/trading-journal/intro journalLanding (public journal landing)
/trading-journal/setup-guide tradingJournal (public API key setup guide)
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

When adding a new screen, update `Page`, `src/app/routes.ts`, and `src/app/AppRoutes.tsx` together. Internal navigation in shared UI should prefer React Router `Link` or `NavLink`.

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
- `src/modules/auth/model/useAuthFlow.ts`: authenticated user, auth callback handling, and logout
- `src/modules/identity/model/useIdentityVerificationPrompt.ts`: post-login identity prompt state and verification execution
- `src/modules/search/model/useChartAttachment.ts`: upload validation, preview URL, image attachment readiness
- `src/modules/workspace/model/useWorkspaceSearchFlow.ts`: search submission orchestration, preferences, 429 cooldown/input preservation, and assistant-message reconciliation
- `src/modules/search/model/useChartSearchRealtime.ts`: fetch SSE lifecycle, distinct 429/503 connection failures, and request polling fallback
- `src/modules/workspace/model/useWorkspaceThreads.ts`: chat thread list, selection, deletion, limits, and title updates
- `src/modules/workspace/model/useWorkspaceMessages.ts`: selected-thread message loading and request state
- `src/modules/market/model/useMarketCandles.ts`: `/charts` latest-N or exact-range candle loading, shortage-based older/newer lazy loading, active-series cache composition, stale response protection
- `src/modules/market/model/useMarketCandlePreview.ts`: mini-chart candle loading for workspace search results
- `src/modules/market/model/marketCandleCache.ts`: selection and bounds for the current symbol/timeframe in-memory cache of candles evicted from the display window
- `src/modules/account/pages/AccountProfileForm.tsx`: profile form and server-error state
- `src/modules/payment/model/subscriptionActions.ts`: shared subscription start and user refresh; refresh actions are also prepared for the disabled cancellation/plan-change UI
- `src/modules/account/communityActivity`: account community activity presentation and request-state hook

Rules:

- Cross-screen flows should live in feature hooks or feature modules.
- State used only by one screen belongs in that page component.
- If backend response caching and revalidation become important, consider React Query or a similar tool.
- Long flows such as payments and identity verification should live under `src/modules/{feature}`.

## API Boundary

API calls and request/response types live in the owning domain’s `api/`; `shared/api` contains HTTP, CSRF and session infrastructure only.

Current files:

- `auth.ts`: login URL, current user and account tier, profile update, logout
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

The `search` module owns guest API/server state, while `home` composes the landing. Shared `InputPatternCard`, `SearchResults`, their result cards, and CSS live in search and are exposed through `search/ui.ts` for both workspace and guest consumers. Guest request IDs remain opaque strings rather than member request, thread, or message state.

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

## Key Component Responsibilities

- `AppHeader`: brand and product-stage badge, role-aware navigation, login/logout, locale switcher
- `BusinessFooter`: business information, legal/policy links, support link, TradingView creator/copyright attribution and full license links
- `MarketCandlestickChart`: Lightweight Charts lifecycle, shortage callbacks, viewport-anchor restoration, and DOM/RAF tooltip and overlay interaction
- `marketChartRenderer`: typed data application, appearance, and pane assignment for active and visible candle/indicator series
- `PhoneVerificationPromptModal`: post-login identity verification prompt controlled by `VITE_PHONE_VERIFICATION_PROMPT_ENABLED`; disabled by default
- `ToastViewport`: global toast display

Shared components should not know page-specific business flows. Pass behavior through props.

## Extension Direction

Choose a domain owner before adding a feature. Explicitly expose only symbols with real external consumers. Multiple consumers do not turn domain code into generic shared infrastructure.

Workspace's `useWorkspaceSearchFlow` composes threads, messages, submission, route activation, and logout. Search's `useChartSearchRealtime` receives `enabled` and manages transport, using its own `api/chartSearch.ts` for request polling. Chat-message/search-state reconciliation lives in workspace's `chartSearchMessageState.ts`. The flow hook remains mounted in app, preserving the home-upload/workspace state lifetime.

`WorkspacePage` composes `WorkspaceSearchPreferences`, `WorkspaceThreadList`, and `WorkspaceMessageTimeline`. `useCommunityPostDetail` owns detail loading, in-flight deduplication, comments, reactions and deletion; the page retains routes, focus, dialogs and rendering.

`src/app/useApplicationSession.ts` maps the authenticated user to `{ id, identityVerified }` after login and connects verification completion to a user refresh. Auth does not know route objects or identity, and identity does not reference `AuthUser`. Verification results arriving after session loss do not trigger a user refresh or success notification. The existing prompt feature flag and per-user display policy are preserved.

Shared timeout, caller cancellation, 401 session-expiry notification and error-body parsing live in `shared/api/request.ts`; `ChatApiError` and `ChartSearchApiError` remain domain-owned. Search update types come from a pure search model file; workspace owns its flow-state types and workspace-specific failure copy mapping.

Global translation-key registration remains app composition. Domains own their messages, app combines them, and the shared `Translator` contract does not import app.

## Pre-Work Checklist

- For a new screen, did you update `Page`, `src/app/routes.ts`, and `src/app/AppRoutes.tsx`?
- For a new API, did you add typed functions under `src/modules/{domain}/api`?
- For new styles, did you create a neighboring `*.module.css` file?
- For user-facing copy, should it go into i18n?
- For direct URL access, does the deployment fallback support the route?

## Admin Batch Boundary

`AdminBinanceBatchPage` composes daily/monthly batch screens within the existing ADMIN access control. Hooks under `modules/admin/batch` own request history, execution, and recovery-task server state; execution type, form values, and expanded detail remain local UI state. `modules/admin/batch/api/adminBatch.ts` separates daily/monthly creation endpoints from shared queries, with period-aware types and parsers. Monthly progress inspection starts on demand and refreshes explicitly without polling.

## Home landing composition

The public root (`/`) renders the chart-search `HomePage` with its upload hero, `HomeLandingStory`, and business footer. `TradingJournalLandingPage` lives at `/trading-journal/intro`, while the former `/chart-search` path redirects to `/`. Text links in `ProductLandingSwitch` connect the two landings, and the shared header's Journal link still opens the working journal at `/trading-journal`. `src/modules/home` owns the chart-search introduction, historical cases, recent comparisons, and return-to-upload CTA. `StoryCaseCarousel` shares slide behavior between historical and recent cases; Korean and English copy lives in `src/modules/home/messages/homeStory.ts`. `src/modules/trading-journal` owns the journal landing's capital chart, calendar, and hypothetical trade review UI built from actual Binance hourly candles.

Admin owns a single Korean keyed catalogue. Existing and future administrator screens do not require English translation or multilingual design. App registers that catalogue in both locales for Translator compatibility, supplies Korean admin chrome, and hides locale switching while preserving the public product locale preference. See [administrator language policy](../../ko/admin/admin-ui-policy_ko.md).
