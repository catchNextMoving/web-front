# FRONTEND_IMPLEMENTATION

## Purpose
This document describes the current frontend structure and the main functional areas in `web-frontend`.

It is not written as a change history. It is intended to help contributors understand the current responsibilities, where authentication/payment/token features live, and where future integrations should be connected.

## Related Documents

- `DOCS/eng/frontend/FRONTEND_ARCHITECTURE.md`: routing, state ownership, API boundaries, and extension direction
- `DOCS/eng/frontend/FRONTEND_STYLING.md`: CSS Modules, global CSS rules, and style file placement
- `DOCS/eng/frontend/FRONTEND_FEATURE_FLOWS.md`: login, identity verification, search, account, and legal page flows
- `DOCS/ko/payment/PORTONE_INTEGRATION_TODO_ko.md`: PortOne identity verification/payment implementation TODO
- `DOCS/eng/payment/PG_REVIEW_CHECKLIST.md`: PG review preparation checklist

## Tech Stack
- React
- TypeScript
- Vite
- React Router
- CSS Modules for page/component styles, with minimal global CSS
- Browser `fetch` for API calls

## Main Directories
```text
src/
  app/                   App, AppRoutes, routes, i18n assembly
  modules/{domain}/      Domain-owned pages, UI, state, API, messages
    pages/               Route screens
    components/          Domain UI
    model/               State, flows, rules
    api/                 Server contracts and adapters
    messages.ts          Korean/English messages
  shared/                Transport, translation contracts, config, generic UI
  index.css              Global foundations
  main.tsx               App entry
```

## App Entry and Routing
### `src/main.tsx`
The React mount entry point. It wraps the app in `BrowserRouter`.

### `src/app/App.tsx`
The top-level app composition point.

Responsibilities:
- Resolves the current page from `useLocation()`
- Wires SPA `page_view` analytics
- Manages toast messages
- Composes global identity verification prompt UI
- Connects auth/search feature hooks to route components

### `src/app/AppRoutes.tsx`
Defines the React Router `<Routes>` and `<Route>` table. It connects route paths to page components and passes the app-level props they need.

Route props are grouped by responsibility:
- `chrome`: shared header/chrome props such as user, locale, login, and logout handlers
- `homeSearch`: home upload/search-start state and handlers
- `workspace`: workspace thread/message/search-composer state and handlers

The chart-search landing `HomePage` is statically used at the root (`/`). `TradingJournalLandingPage` at `/trading-journal/intro` renders through `React.lazy()` and `Suspense`, as do `AccountPage`, `LegalPage`, `MarketChartPage`, `PricingPage`, and `WorkspacePage`. The former `/chart-search` path redirects to `/`. Text links in `ProductLandingSwitch` connect the two public landings; the shared header's Journal link still opens the working `/trading-journal` screen.

### `src/app/routes.ts`
Maps between the shared `Page` type and URL paths.

The current page type is defined in `src/shared/types.ts`.

```ts
export type Page =
  | 'account'
  | 'admin'
  | 'adminBatch'
  | 'authCallback'
  | 'community'
  | 'home'
  | 'journalLanding'
  | 'identityVerificationRedirect'
  | 'legal'
  | 'marketChart'
  | 'paymentRedirect'
  | 'pricing'
  | 'privacy'
  | 'refundPolicy'
  | 'terms'
  | 'tradingJournal'
  | 'workspace'
```

Current route mapping:
- `/` -> `home`
- `/chart-search` -> redirects to `/`
- `/trading-journal/intro` -> `journalLanding`
- `/trading-journal` -> `tradingJournal`
- `/workspace` -> `workspace`
- `/account` -> `account`
- `/auth/callback` -> `authCallback`
- `/charts` -> `marketChart`
- `/pricing` -> `pricing`
- `/legal` -> `legal`
- `/terms` -> `terms`
- `/privacy` -> `privacy`
- `/refund-policy` -> `refundPolicy`

## Feature Flow Hooks

### `src/app/useApplicationSession.ts`
`src/app/useApplicationSession.ts` maps the authenticated user to `{ id, identityVerified }` after login and connects verification completion to a user refresh. Auth does not know route objects or identity, and identity does not reference `AuthUser`. Verification results arriving after session loss do not trigger a user refresh or success notification. The existing prompt feature flag and per-user display policy are preserved.

### `src/modules/auth/model/useAuthFlow.ts`
Owns the app-level authentication flow.

Responsibilities:
- Load the current user on initial app entry
- Resolve the user when app supplies `isAuthCallback`, then invoke the completion callback; app decides to replace the URL with `/`
- Send login start/complete/failure and logout analytics events
- Set GA4 User-ID only from `accountId`, mapped from the permanent service `userId`, and clear it on successful logout or session expiry. Never substitute personal information; guard against delayed auth responses restoring a stale ID.
- Run chart-search SSE/polling cleanup before the logout API and request reconnect through the failure callback

### `src/modules/identity/model/useIdentityVerificationPrompt.ts`
Owns post-login identity-verification prompting independently from authentication state.

Responsibilities:
- Decide whether an eligible user should see the one-time prompt
- Persist prompt dismissal per user
- Verify a minimal subject, invoke the completion callback and show toast feedback; app connects the authenticated-user refresh

### `src/modules/workspace/model/useWorkspaceSearchFlow.ts`
Owns the chart upload and backend chat/search flow.

Responsibilities:
- Uses `useChartAttachment()` on home and workspace for upload file input, drag-and-drop, preview URL, and image attachment readiness
- Delegate chat thread and message request state to the workspace hooks
- Submit multipart chat messages with `contentJson` search preferences
- Replace snapshot requests completely and merge only live events with previous request state
- Update assistant message `contentJson` by `assistantMessageId`
- Reflect assistant snapshots directly so `inputPattern` can render first while the request is still `RUNNING`
- Send upload/search analytics events

### `src/modules/search/model/useChartSearchRealtime.ts`
Owns the selected thread's realtime transport lifecycle.

Responsibilities:
- Subscribe through credentialed fetch SSE and handle initial/reconnect `snapshot` plus live `chart-search` events
- Classify initial 429/503 machine codes, wait for `Retry-After`, and hand off with `Last-Event-ID`
- Fall back to request polling for PENDING/RUNNING searches when SSE is unavailable or degraded
- Stop and resume realtime transports around logout

### `src/modules/workspace/model/useWorkspaceThreads.ts` and `useWorkspaceMessages.ts`
Own workspace conversation state independently from chart-search execution.

Responsibilities:
- Load, select, delete, and rename threads
- Enforce the thread-count guard before creating a thread
- Load and clear the selected thread's messages while rejecting stale responses

### `src/modules/search/model/useChartAttachment.ts`
Owns chart image attachment state.

Responsibilities:
- Handles file input, drag-and-drop, and workspace clipboard image paste through the same validation and preview flow
- Allows only `image/png` and `image/jpeg`
- Rejects files larger than `maxImageFileBytes` currently 8MB
- Creates and revokes preview object URLs
- Prevents search submission before image decoding is ready
- Exposes `fileSizeBucket()` for upload analytics

### `src/modules/market/model/useMarketCandles.ts`
Owns candle data loading for the market chart page.

Responsibilities:
- Loads the latest available candles for normal entry using the selected `listingId`, `timeframe`, and range size
- Selects and loads catalog-provided monthly `1M` and yearly `1y` candles with Korean/English group labels; preserves case in API requests, URLs, and the summary
- Timeframe group units and button accessible names use Korean `초·분·시·일·주·월·년` or English `s·m·h·d·w·M·y`; no forced uppercase conversion, so minutes and months remain distinct
- Computes forward month/year range ends using the UTC calendar; pagination and indicator warmup exclude the existing boundary candle using timestamps ±1 second
- Skips zero-count warmup requests and displays short monthly/yearly histories as returned; results may include forming candles, and similarity-search support remains unchanged
- Loads the exact `startTime`/`endTime` candle range for search-result entry
- Converts the visible logical-range shortage plus an off-screen buffer into one older/newer lazy-loading request of at least 180 and at most 1,000 candles
- Bounds the display window at 5,000 candles and reuses candles evicted from the opposite edge through a current-symbol/timeframe in-memory cache of at most 5,000 candles
- Deduplicates identical range requests
- Resets the in-memory cache and lazy-loading state when the symbol or timeframe changes
- Prevents stale responses from a previous symbol/timeframe from entering the active chart

### `src/modules/market/model/useMarketCandlePreview.ts`
Loads and cancels exact-range candle requests for workspace result-card previews. The result component only renders the returned state and never calls the API directly.

### `src/modules/market/model/marketLabels.ts`
Provides market chart labels for asset classes and instrument types.

## Pages
### `src/modules/home/pages/HomePage.tsx`
The service landing and upload screen.

Guests use `GuestChartSearchPanel` and `useGuestChartSearch` to view final results. A `GuestChartSearchProvider` outside the routes in `AppRoutes` keeps the image, latest result, pending request, and cooldown in application memory across navigation. Refresh resets the state; browser storage is not used. Signed-in users retain the existing app-supplied member search handlers. Both reuse `HomeChartUpload`, whose attached thumbnail opens an enlarged image even while searching. Workspace and landing search share `shared/ui/ImagePreviewDialog`, accepting image URLs and localized labels as props. Its body portal prevents clipping by the landing layout. Input-pattern and result UI is exposed through `src/modules/search/ui.ts`. Result UI is lazy-loaded after the response so the chart library stays out of the initial landing bundle.

Responsibilities:
- Renders the app header
- Renders responsive hero copy
- Shows the chart image upload UI
- Shows clean-source chart guidance below the upload panel
- Provides the analysis start action
- Displays business/footer information

### `src/modules/workspace/pages/WorkspacePage.tsx`
The chart analysis workspace.

Responsibilities:
- Displays backend chat threads
- Shows only the title, last-message time, and message count on thread cards; `lastMessagePreview` is not rendered
- Opens the rename dialog from the thread `...` menu and closes the menu on outside click or `Escape`
- Normalizes rename input and limits it to 1–40 characters in the frontend, then updates the sidebar from the successful response
- Accepts the current image through the composer `+` button, drag-and-drop, or image paste (Ctrl+V / ⌘V) in the composer input
- Clears the current attachment and object URL from the preview's top-right remove button before sending while preserving the draft prompt
- Accepts the prompt
- Auto-expands the prompt input up to 3 lines, then switches to internal scrolling
- Lets the user configure search preferences
- Shows beta, clean-chart, search-option, and current coverage guidance in an empty analysis session
- Opens search preferences as an overlay above the composer without shrinking the message timeline
- Submits image-required search requests through the chat API
- Shows user messages and assistant search states
- Shows each user-message attachment's `originalFilename` in the request details
- Keeps one loading indicator with stage-specific copy immediately after the active user request without duplicating the progressive input-pattern card
- Adds a thin divider after each completed question-answer turn
- Opens user-message image attachments only by mouse click, not Enter/Space, in a viewport-sized preview that preserves the original aspect ratio
- Closes the image preview by close button, backdrop click, or `Escape`, with keyboard focus restored after closing
- Resolves the enlarged preview by attachment ID from the current message, closing it when an image replacement response removes the attachment
- `useWorkspaceTimelineScroll` saves each session's message anchor, viewport offset, and expanded sections, restoring them on return from a chart or another session. First visits, explicit submissions, and existing bottom-following views track the latest history; reading older history preserves the position.
- `useWorkspaceSearchFlow` owns the UI memory store across route changes. Session deletion and logout clear the applicable views; page refresh does not retain them. Loading placeholders do not overwrite saved positions, and image loads/resizes restore the anchor.
- Delegates assistant result rendering to `WorkspaceSearchResults`

Responsive composition:
- At 980px or below, `WorkspaceSessionSidebar` provides one row of branding, session access, and new analysis, plus a session modal occupying 80% of the viewport width. `useCompactWorkspace` subscribes to width changes; desktop retains the existing sidebar.
- Compact search preferences open from a 29px gear inside the composer. Empty sessions show a collapsed search-option guide and start at the beginning of the guidance.
- Compact user requests place 117×98px images below the request label on the left, with filenames, request text, and dates on the right. Top result charts scroll horizontally; at 680px or below, input patterns use a 110px graph and two-column metadata.
- See the responsive workspace section in `FRONTEND_STYLING.md` for layout and breakpoint details.

### `src/modules/workspace/components/WorkspaceSearchResults.tsx`
`chartSearchNeedsInput.ts` identifies `SEARCH_NEEDS_INPUT`, `missing_chart_metadata`, and image-replacement codes while normalizing legacy `missingFields` aliases to six standard codes. `workspaceNeedsInputPresentation.ts` maps the normalized codes to Korean/English field labels and guidance. Server `message`, `errorMessage`, warning copy, and unknown raw fields are never rendered. `chartSearchMessageState.ts` removes the associated USER image for replacement responses and preserves rejection across delayed history responses.

Renders assistant search results inside the workspace.

Responsibilities:
- Composes assistant search rendering by status
- Reads `contentJson.resultSet` with `readResultSet` from `chartSearchResponse.ts`
- Renders ordinary `NEEDS_INPUT` from structured codes and normalized missing fields as localized guidance and a field list, falling back to general guidance for historical data without fields
- Renders localized replacement guidance for `IMAGE_REPLACEMENT_REQUIRED` even when server copy is absent
- Maps `FAILED` `errorCode` values to Korean/English i18n copy through `workspaceSearchErrorPresentation.ts` without rendering backend-authored messages
- Uses the shared `SearchResults` component to display up to four valid results as `SearchResultCard` previews
- Shows remaining results as a collapsible list
- Navigates to `/charts` with `chartTarget` query params when a result is clicked

The recommended server-side chart-search progress contract lives in `DOCS/eng/chart-search/PROGRESSIVE_CHART_SEARCH_CONTRACT.md`.

### `src/modules/search/components/InputPatternCard.tsx`
Guest search submits only the original file in the `image` field. `GuestSearchResults` passes `inputPattern` from the single final response to this card.
In the workspace, `WorkspaceMessageTimeline.tsx` displays the same card as soon as the assistant message contains `contentJson.inputPattern`, even during `RUNNING`. The card stays visible when the final message includes that field.

Responsibilities:
- Displays asset class, symbol, timeframe, point count, instrument type, and extraction confidence
- Displays `inputPattern.extractionMethod` as an extraction-method badge in the card title
- Maps only `database`, `database_with_image_tail`, and `image_fallback` to user-facing labels, omitting the badge for missing or unknown values
- Renders extracted input-pattern points as a compact line graph
- Uses a unique SVG gradient id so multiple cards can render in message history without DOM id collisions

### `src/modules/search/components/SearchResultCard.tsx`
Displays similar-window result cards and mini candlestick charts for guests and workspace users. Candle request state belongs to `src/modules/market/model/useMarketCandlePreview.ts`.

Responsibilities:
- Builds the result card link
- Loads preview candles for each result
- Renders the compact Lightweight Charts candlestick preview

### `src/modules/search/model/chartInputPattern.ts`
`readInputPattern` parses the input pattern from final guest responses and workspace messages. An unspecified input exchange stays `null` even when a result includes an exchange.

### `src/modules/search/model/chartSearchResponse.ts`
`readResultSet` parses the result list and each `chartTarget`. `chartSearchPresentation.ts` builds the `/charts` navigation URL from the target.

### `src/modules/account/pages/AccountPage.tsx`
The user account page.

Responsibilities:
- Shows the logged-out state
- Displays read-only name/email and editable nickname/phone fields
- Replaces the global authenticated user from the successful `PATCH /api/v1/auth/me` response
- Composes the community activity panel
- Shows identity verification, token balance, payment information, and payment history as currently unavailable

`AccountProfileForm` owns profile form state and server errors. `AccountCountryCallingCodeDropdown` owns country-code selection and keyboard interaction. `accountPhoneNumber` validates country-specific numbers with `libphonenumber-js` and normalizes them to E.164.

`src/modules/account/communityActivity/components/AccountCommunityActivity.tsx` renders authored, liked, and bookmarked posts/comments. `useAccountCommunityActivity.ts` owns tab selection, ten-item server pagination, retry, and request state. Selecting the current page is ignored. Comment activity links use `postCategory`, `postId`, and the comment id to navigate to the exact source comment.

Unavailable panels do not call payment, subscription, or token-ledger APIs.

### `src/modules/market/pages/MarketChartPage.tsx`
The market chart viewer.

Responsibilities:
- Loads the market catalog from the backend
- Composes catalog selection, chart preferences, symbol-combobox interaction, candle loading, and chart presentation
- Reads search result query params such as `listingId`, `timeframe`, `startTime`, and `endTime`
- Queries the latest N candles for normal entry and an exact OHLCV time range for search-result entry
- Composes `MarketIndicatorToolbar`, `MarketChartMetrics`, and `MarketCandlestickChart`
- Loads older/newer candle ranges while the chart is panned

### `src/modules/market/pages/MarketChartControls.tsx`
Owns the control area for the market chart viewer.

Responsibilities:
- Asset class, exchange, and instrument type selects
- Timeframe buttons

### `src/modules/market/model/useMarketSymbolCombobox.ts`
Owns symbol filtering, open/close state, keyboard navigation, and active-option synchronization for the searchable symbol combobox.

### `src/modules/market/model/useMarketChartPreferences.ts`
Owns persisted active indicators, calculation and appearance settings, moving-average settings, and the dynamic warmup derived from enabled calculations.

### `src/modules/market/components/MarketIndicatorToolbar.tsx`
Owns quick indicator toggles, the categorized indicator picker, and settings-dialog interaction.

### `src/modules/market/components/MarketChartMetrics.tsx`
Presents selected-listing metadata and OHLCV summary values calculated in one pass over the displayed candles.

### `src/modules/payment/pages/PricingPage.tsx`
The pricing page.

Responsibilities:
- Shows the planned pricing/token top-up products
- Provides product structure and CTA space before payment API integration is finalized
- Renders as an independent route page with header/footer

Search result navigation uses this URL contract:

```text
/charts?listingId={listingId}&timeframe={timeframe}&startTime={startTime}&endTime={endTime}&highlightStartTime={highlightStartTime}&highlightEndTime={highlightEndTime}
```

The chart page uses `listingId`, `symbol`, and `timeframe` for initial selection. When valid `startTime` and `endTime` values are both present, it loads that exact initial range; otherwise it loads the latest N candles that actually exist. `highlightStartTime` and `highlightEndTime` are reserved for the future highlighted-range overlay.

### `src/modules/market/components/MarketCandlestickChart.tsx`
The chart rendering component for market candles.

Responsibilities:
- Owns the Lightweight Charts instance and keeps it stable across locale changes
- Subscribes to visible-range changes and passes the actual missing candle count and movement direction to lazy-loading callbacks
- Restores the viewport from a candle-time anchor after prepending or trimming either edge
- Rebuilds chart/series topology only when active or visible indicator topology changes and preserves existing series for candle updates
- Updates the tooltip, highlight range, and Bollinger background overlay through DOM refs and animation frames to limit React rendering during pointer movement and panning

### `src/modules/market/components/marketChartLazyLoading.ts`, `src/modules/market/components/marketChartViewport.ts`
Convert visible logical-range shortage and off-screen buffer into a request count, and restore the logical viewport from candle-time anchors across prepend/trim updates.

### `src/modules/market/components/marketChartUpdates.ts`
Applies only the latest pending update after mouse/touch interaction and momentum have settled for 120ms, preventing data replacement from changing the Lightweight Charts base index while its drag-start offset is still active. Viewport restoration and tooltip/overlay data use this application time. Additional loading from older rendered data is suppressed while pending. Chart recreation and disposal cancel queued work and detach listeners.

### `src/modules/market/model/marketCandleCache.ts`
Retains at most 5,000 candles evicted from the current symbol/timeframe display window. It restores data without an API call only when it can satisfy the complete requested batch, and prefers cached candles nearest to the active display range.

### `src/modules/market/components/marketChartRenderer.ts`
Creates typed series only for active and visible candle/indicator plots, applies data and appearance, and assigns panes from the registry. Data updates are separated from pane placement, while color and line-width settings stay out of calculation inputs to avoid unnecessary series recreation and indicator recomputation.

## Shared Components
### `src/modules/shell/components/AppHeader.tsx`
The global header component.

Responsibilities:
- Brand logo
- Product-stage badge controlled by `VITE_PRODUCT_MODE` (`beta` by default)
- Primary navigation. Pricing is visible only to admin users; Charts and Workspace remain available to regular navigation.
- The signed-in user menu shows the Admin and Grafana monitoring links only to admin users. Grafana opens in a new tab and uses `http://localhost:3001` for local development or the public `VITE_GRAFANA_URL` setting passed from a GitHub Repository Variable through a Docker build argument. The link is hidden when a deployed URL is missing or is not HTTP(S).
- On mobile, primary navigation is shown as a single-row horizontal scroll list.
- Google login button
- Logout button
- Locale switcher. At 680px or below, `AppHeaderMobileMenu` contains login, locale, and account actions; primary navigation remains in a second row below the branding. Outside clicks, Escape, focus leaving, and item activation dismiss the menu.

### `src/modules/identity/components/PhoneVerificationPromptModal.tsx`
The post-sign-up identity verification prompt modal.

Policy:
- The user is eligible when they are logged in and `identityVerified` is false.
- A per-user localStorage key records whether the prompt has been shown.
- Once dismissed, the automatic prompt is not shown again for that user.
- The account verification panel is currently unavailable, so verification can only be started from the post-login prompt.

Current localStorage key:

```text
catchnexttrading:phone-verification-prompt-seen:{userId}
```

If the backend later provides an explicit new-user flag or verification prompt policy, the localStorage-based check should be replaced with server-driven logic.

### `src/shared/ui/ToastViewport.tsx`
Displays global toast messages.

## API Layer
API calls live under `src/modules/{domain}/api`.

### `src/modules/auth/api/auth.ts`
Handles authentication and current-user APIs.

Maps `accountTier` from `GET`/`PATCH /api/v1/auth/me` into required `AuthUser.accountTier`, defaulting missing fields to `FREE`. Profile PATCH sends only `nickname` and `phoneNumber`. See [Account Tier](ACCOUNT_TIER.md) for tier display and refresh after subscription changes.

Current main types:
- `AuthProvider`
- `AuthUser`
- `AccountTier`
- `UpdateMyProfileInput`

Current main functions:
- `getGoogleLoginUrl()`
- `getCurrentUser()`
- `updateMyProfile()`
- `logout()`

`getCurrentUser()` calls:

```text
GET /api/v1/auth/me
```

Identity verification is owned by `src/modules/identity/api/identity.ts` and `src/modules/identity`.

### `src/modules/workspace/api/chat.ts`
Handles backend chat thread and message APIs for the workspace image-search flow.

Main types:
- `ChatThread`
- `ChatMessage`
- `ChatAttachment`
- `ChatMessageInput`

Current main functions:
- `fetchChatThreads()`
- `fetchChatMessages()`
- `createChatThread()`
- `createChatMessage()`
- `updateChatThreadTitle()`
- `chatAttachmentUrl()`

### `src/modules/market/api/marketData.ts`
Handles market catalog and candle APIs for `/charts`.

Current main types:
- `MarketCatalog`
- `MarketListing`
- `MarketListingStatus`
- `MarketCandle`
- `MarketCandleRequest`
- `MarketCandleResponse`
- `MarketTimeframe`

Current main functions:
- `fetchMarketCatalog()`
- `fetchMarketCandles()`
- `fetchLatestMarketCandles()`

Current APIs:

```text
GET /api/v1/market/catalog
GET /api/v1/market/candles?listingId={listingId}&timeframe={timeframe}&startTime={startTime}&endTime={endTime}
GET /api/v1/market/candles/latest?listingId={listingId}&timeframe={timeframe}&limit={limit}&endTime={endTime?}
```

`VITE_API_BASE_URL` is used as the API origin. There is no localhost fallback in this API file.

The catalog parser preserves `defaultListingId`, `tradingSupported`, and the detailed listing `status`. Unsupported and delisted listings remain selectable for historical charts; the UI distinguishes them without disabling candle requests.

## Identity Verification Flow
Current frontend flow:

1. User completes Google login and returns to `/auth/callback`
2. Frontend calls `getCurrentUser()`
3. If `VITE_PHONE_VERIFICATION_PROMPT_ENABLED=true`, `identityVerified` is false, and the prompt has not been shown for that user, the verification prompt modal appears. The prompt is disabled by default.
4. User clicks `Verify now`
5. Frontend calls `startPhoneVerification()`
6. If the backend returns `redirectUrl`, the browser navigates to it
7. If no `redirectUrl` is returned, an informational toast is shown as temporary behavior

Recommended final flow:

1. Frontend calls the prepare API
2. Backend returns `storeId`, `channelKey`, and `identityVerificationId`
3. Frontend runs the PortOne identity verification SDK
4. Frontend calls the complete API with `identityVerificationId`
5. Backend verifies the result directly with the PortOne REST API
6. Backend grants 3 free tokens when the CI is new
7. Frontend refetches `/me` and updates `identityVerified` and `tokenBalance`

## Token and Payment UI Policy
The account page is structured around:

- Basic account information
- Nickname and phone editing
- Community activity
- Currently unavailable panels for token balance, phone identity verification, payment information, and payment history

Once payment/top-up contracts are finalized, the frontend can add:

- Token product selection
- PortOne payment request
- Token grant result after payment completion
- Payment history
- Cancellation/refund status

The account page currently does not call payment, subscription, or token-ledger APIs. When those features return, backend policy keeps payment transaction records separate from the token ledger, so the frontend must avoid mixing payment history with token usage/grant history in one list.

## i18n
Domains own their messages, and app composes the complete locale catalogues.

- Common messages and translation type contracts: `src/shared/i18n/common.ts`, `src/shared/i18n/schema.ts`
- Domain messages: `src/modules/{domain}/messages.ts`
- Domains with multiple message files: `src/modules/{domain}/messages/` and a public `messages.ts`
- Catalogue assembly and message-key registration: `src/app/i18n.ts`

New user-facing strings should generally be added through i18n messages, and Korean/English entries should be updated together.

Keep i18n files encoded as UTF-8 when editing Korean and English copy.

## Styling
Base styles live in `src/index.css` and minimal shared utilities live in `src/app/App.css`.
Page and component styles should live next to their owner as `*.module.css`.

Current styling approach:
- CSS Modules for pages and components
- Minimal global utilities only, such as shared focus and eyebrow text styles
- Most cards use border radii of 8px or less
- The home page uses a background-image hero layout
- The workspace uses a dark work-surface layout
- The account page uses scannable panels for profile and community activity

## Useful Next Cleanup Points
- Align identity verification API calls with the backend PortOne prepare/complete flow
- Add `src/modules/payment/api/payment.ts` or `src/modules/{domain}/api/billing.ts` when payment APIs are finalized
- Add `src/modules/{domain}/api/credit.ts` when token ledger APIs are finalized
- When adding payment or identity redirect pages, update `src/app/AppRoutes.tsx` and `src/app/routes.ts` together

## Admin Batch Operations

`src/modules/admin/pages/AdminBinanceBatchPage.tsx` composes the ADMIN-only screen at `/admin/batch/binance`. Hooks under `modules/admin/batch/model` own query and submission state; `modules/admin/batch/api/adminBatch*.ts` owns API calls and response validation.

The manual execution tab supports daily batches and monthly gap recovery. Monthly defaults are the previous UTC month, both markets, and explicit symbols; source intervals follow a fixed server policy. Shared request types distinguish daily `targetDay` from monthly `targetMonth` using `periodType`. Monthly request details connect to the latest execution with the same request ID and the current tasks for the entire month. Submissions are guarded against duplicate in-flight requests; uncertain outcomes direct the operator to check history first.

Daily symbol details retain each stage's total duration and add Feature preparation, write-queue, and write-and-commit timings from `timeline`. Missing or null optional timings are normalized to `No measurement`, while zero remains a measured value. Write-and-commit time shared by a grouped transaction is never summed across symbols. The user-facing label for `GENERATING_FEATURES` is `Vector generation & storage`.

Copy lives in `src/modules/admin/messages/admin.ts`, `adminBatch.ts`, and `adminMonthly.ts`; styling uses the existing batch CSS Modules. The [batch dashboard guide (Korean)](../../ko/admin/binance-batch-dashboard_ko.md) documents the operational contract and state meanings.

## Home landing cases and static charts

- The four sections cover intent reflected in charts, historical examples, similar chart patterns, and the return-to-upload CTA.
- Historical cases describe an anonymous hedge fund team comparing the Dow and an anonymous trader comparing Bitcoin. Identities, sources, and data-use conditions remain in `scripts/data/home-story`.
- The recent case displays 106 completed daily candles each for CLOUSDT and MAGMAUSDT, 2026-05-20 through 2026-09-02. Static SVGs contain candles and volume without indicator overlays. Page visits do not query the DB or refresh prices.
- Generators and source data live in `scripts/home` and `scripts/data/home-story`; rendered assets live in `public/images/home`. Transformations are documented in `RECENT_CASES.md`, `BITCOIN.md`, and the data README.

## Journal setup guide and connection gating

`AppRoutes.tsx` lazily routes the public `TradingJournalSetupGuidePage` at `/trading-journal/setup-guide`. Domain `messages/setupGuide.ts` owns localized copy; `public/images/binance-api-guide` owns screenshots and provenance.

`useTradingJournalOverview` gates summary, calendar, position, symbol, ledger, and wallet hooks on a confirmed connection. It derives the selected episode date range from calendar results and reloads the calendar when sync settles. The page combines an accessible notice with disabled fieldset/inert presentation. Shared `AuthControls` account actions omit the duplicated journal shortcut while primary navigation retains it.
