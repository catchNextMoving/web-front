# FRONTEND_FEATURE_FLOWS

This document describes the current frontend user flows and the code locations involved.

## Google Login

Related files:

- `src/app/App.tsx`
- `src/modules/shell/components/AppHeader.tsx`
- `src/app/useApplicationSession.ts`
- `src/modules/auth/model/useAuthFlow.ts`
- `src/modules/auth/api/auth.ts`

Flow:

1. User clicks the Google login button in the header.
2. `handleGoogleLogin()` in `useAuthFlow()` runs.
3. `getGoogleLoginUrl()` returns the backend OAuth2 endpoint.
4. The browser navigates to `/oauth2/authorization/google`.
5. Backend OAuth handling redirects back to `/auth/callback`.

Current login URL:

```text
{VITE_API_BASE_URL}/oauth2/authorization/google
```

## Auth Callback

Related files:

- `src/app/App.tsx`
- `src/app/AppRoutes.tsx`
- `src/app/useApplicationSession.ts`
- `src/modules/auth/model/useAuthFlow.ts`
- `src/modules/auth/api/auth.ts`

Flow:

1. User lands on `/auth/callback`.
2. React Router renders the `/auth/callback` route.
3. App resolves the current page as `authCallback`, supplies `isAuthCallback`, and `useAuthFlow()` calls `getCurrentUser()`.
4. On success, `authUser` is updated.
5. If `VITE_PHONE_VERIFICATION_PROMPT_ENABLED=true` and the user is eligible, `PhoneVerificationPromptModal` is shown. The current default is disabled.
6. `useNavigate('/', { replace: true })` replaces the URL with `/` and returns to home.

On failure:

- Show login failure toast.
- Return to home.

## Current User

Related file:

- `src/modules/auth/api/auth.ts`

API:

```text
GET /api/v1/auth/me
```

The response is mapped from `AuthMeResponse` to `AuthUser`.

Fields commonly used by screens:

- `id`
- `email`
- `name`
- `identityVerified`
- `tokenBalance`
- `status`

## Logout

Related files:

- `src/app/useApplicationSession.ts`
- `src/modules/auth/model/useAuthFlow.ts`
- `src/modules/auth/api/auth.ts`

API:

```text
POST /api/v1/auth/logout
```

Call order:

1. Synchronously abort chart-search fetch SSE and clear polling intervals.
2. Call the backend logout API.
3. Clear authentication state on success.
4. Keep authentication and reconnect the selected-thread SSE on failure.

On success:

- Set `authUser` to `null`.
- Close the identity verification prompt.

## Identity Verification Prompt

`src/app/useApplicationSession.ts` maps the authenticated user to `{ id, identityVerified }` after login and connects verification completion to a user refresh. Auth does not know route objects or identity, and identity does not reference `AuthUser`. Verification results arriving after session loss do not trigger a user refresh or success notification. The existing prompt feature flag and per-user display policy are preserved.

Related files:

- `src/app/useApplicationSession.ts`
- `src/modules/auth/model/useAuthFlow.ts`
- `src/modules/identity/model/useIdentityVerificationPrompt.ts`
- `src/modules/identity/components/PhoneVerificationPromptModal.tsx`
- `src/modules/auth/api/auth.ts`

Display conditions:

- `VITE_PHONE_VERIFICATION_PROMPT_ENABLED` is `true`.
- User is logged in.
- `identityVerified` is false.
- There is no per-user localStorage prompt record.

localStorage key:

```text
catchnexttrading:phone-verification-prompt-seen:{userId}
```

Current verification APIs:

```text
POST /api/v1/identity-verifications/kr/portone/prepare
POST /api/v1/identity-verifications/kr/portone/complete
```

Current Danal/PortOne flow:

```text
prepare API -> PortOne requestIdentityVerification -> complete API -> refetch /me
```

On mobile/redirect return, `/identity-verification/redirect` completes verification using the pending or query `identityVerificationId`. See `DOCS/ko/payment/PORTONE_INTEGRATION_TODO_ko.md` for the implementation checklist.

## Chart Upload and Search

### Guest landing search

`HomePage` renders `GuestChartSearchPanel` for guests. `useGuestChartSearch` reuses `useChartAttachment` for one image, then calls `GET /api/v1/public/chart-search/session` followed by `POST /api/v1/public/chart-search` on submission. Both requests include cookies; the POST uses the existing CSRF header. Its timeout is `max(150 seconds, timeoutSeconds + 30 seconds)`, with no automatic POST retry.

During search, the UI shows one loading label with a spinner and disables image removal, file selection, drops, and duplicate submission. File dragging highlights the upload border. Clicking the attached thumbnail or pressing Enter/Space opens an enlarged preview at its original aspect ratio, including during a search. The preview button is separate from the file-selection label so opening it does not trigger replacement. Close it with the close button, backdrop, or Escape; scrolling and keyboard focus are contained while open and previous focus is restored on close. It does not use SSE, polling, or continuation. `SUCCEEDED` uses the search module's shared `InputPatternCard` and `SearchResults`, the existing public `/api/v1/market/**` APIs, and `/charts`. `NOT_FOUND` suggests another image; `NEEDS_INPUT` asks for an image with a clear symbol, timeframe, price axis, and candles. Limit, concurrency, and capacity errors block resubmission for `Retry-After` or `details.retryAfterSeconds`. A route-independent `GuestChartSearchProvider` keeps the image, latest result, and cooldown in application memory. Navigating away and back in the same tab restores the view and keeps waiting for an existing request without submitting it again. Removing or replacing the image clears the previous result; refresh or application teardown resets all state. There is no search-history list, browser storage, or restoration API. Signed-in users keep the workspace flow below.

Related files:

- `src/modules/home/pages/HomePage.tsx`
- `src/modules/workspace/pages/WorkspacePage.tsx`
- `src/modules/search/model/useChartAttachment.ts`
- `src/modules/workspace/model/useWorkspaceSearchFlow.ts`
- `src/modules/search/model/useChartSearchRealtime.ts`
- `src/modules/workspace/model/useWorkspaceThreads.ts`
- `src/modules/workspace/model/useWorkspaceMessages.ts`
- `src/shared/types.ts`
- `src/modules/workspace/api/chat.ts`
- `src/modules/market/api/marketData.ts`

Flow:

1. User selects or drags a chart image on home, or attaches it from the workspace composer `+` button, drop target, or clipboard paste.
2. `useChartAttachment()` validates file type and size, then creates the preview URL.
3. Submit stays disabled until the image attachment is ready.
4. User starts analysis. The image is required, while the natural-language prompt is optional.
5. App navigates to `/workspace`.
6. `submitMessage()` sends `multipart/form-data` through `POST /api/v1/chat/threads` or `POST /api/v1/chat/threads/{threadId}/messages`.
7. `contentJson` includes `resultLimit` and `searchPreferences`.
8. The backend stores the user message, creates an async chart search request, and returns quickly.
9. The workspace reloads messages and subscribes to `GET /api/v1/chart-search/stream?threadId={threadId}` through a fetch response stream with `credentials: 'include'`.
10. Initial and reconnect `snapshot` events replace each request by `requestId`; only live `chart-search` events merge with previous state.
11. Each state updates the matching assistant message by `assistantMessageId` and applies `assistantContentJson`.
12. If SSE is unavailable or errors, the workspace falls back to polling `GET /api/v1/chart-search/requests/{requestId}` for PENDING/RUNNING requests.
13. A valid snapshot disables polling fallback. HTTP codes distinguish the four-connection cap from Redis failures, and reconnection waits for `Retry-After` and sends `Last-Event-ID`.
14. During `RUNNING`, if `contentJson.inputPattern` exists, the workspace renders the input-pattern card first.
15. When the search becomes `SUCCEEDED`, the same assistant message renders both `contentJson.inputPattern` and `contentJson.resultSet`.
16. First visits and explicit search submissions move to the latest history. Result updates preserve the reading position when viewing older history. Returning from a chart or another session restores each session's position and expanded input-pattern/additional-result sections.

When admission returns `429 ACCOUNT_SEARCH_RATE_LIMIT_EXCEEDED`, the workspace preserves the prompt
and image and displays a `details.retryAfterSeconds` countdown. It blocks immediate resubmission until
the countdown ends and does not automatically retry the search request.

Timeline views are stored only in frontend memory. Refreshing the page or logging out resets them, and deleting a session removes its saved view. Loading placeholders do not overwrite saved positions; late image/layout changes restore the visible message and its viewport offset. No backend API change is required.

The recommended chart-search progress contract between frontend, main server, and search server lives in `DOCS/eng/chart-search/PROGRESSIVE_CHART_SEARCH_CONTRACT.md`. It is a baseline proposal; server implementers should review it critically and propose structurally better alternatives when appropriate.

The workspace input handles the first image file in a `paste` event. It reuses the PNG/JPEG and 8MB limit, image replacement, and preview cleanup from the existing upload flow. If there is no image, default paste remains available for text and links. It does not continuously read the clipboard, request extra clipboard permission, or download HTML image URLs. Pasting alone does not submit a search; the Send button uses the existing multipart image API. Before sending, the remove button at the top-right of the preview clears only the attached file and its preview URL while preserving the draft prompt. This changes local attachment state and does not call a backend API.

The workspace composer starts at 1 line, auto-expands up to 3 lines, and uses internal scrolling from the fourth line onward.

The workspace preserves the response order from `GET /api/v1/chat/threads`. Thread cards show the title, last-message time, and message count without rendering `lastMessagePreview`. Rename from the `...` menu normalizes and validates 1–40 characters in the frontend, calls `PATCH /api/v1/chat/threads/{threadId}`, and replaces the matching thread with the successful response. Outside click or `Escape` closes the menu.

User-message images render from `attachments[].contentUrl`, and request details show each non-empty `attachments[].originalFilename`.

Current search preference payload:

```json
{
  "resultLimit": 10,
  "searchPreferences": {
    "timeframeMode": "EXACT_TIMEFRAME",
    "symbolMode": "ANY_SYMBOL",
    "assetScope": "SAME_ASSET_CLASS",
    "instrumentTypeScope": "SAME_INSTRUMENT_TYPE"
  }
}
```

Allowed upload types:

```ts
image/png
image/jpeg
```

Upload size limit:

```ts
8MB
```

Ordinary `NEEDS_INPUT` uses `SEARCH_NEEDS_INPUT` and the `missing_chart_metadata` warning, rendering the six standard `missingFields` as localized field labels. SSE, polling/reconnect snapshots, and chat history share the same `contentJson` rendering path. The input boundary normalizes legacy camelCase, `interval`, and date-range aliases; unknown fields and server `message`/`errorMessage`/warning copy are never rendered.

`NEEDS_INPUT` + `IMAGE_REPLACEMENT_REQUIRED` ends search loading and request polling even during image analysis without requiring server-authored copy, and displays Korean/English replacement guidance. Live, polling, and reconnect responses identify the rejected USER image by `userMessageId`; remove it and close any open enlarged preview. The local upload preview is released after successful submission. The server also excludes the attachment from refreshed history, and known rejection states are reapplied to delayed history responses. Users submit a new image through the existing upload flow to start a new search. Ordinary `SEARCH_NEEDS_INPUT` preserves the original image.

See [Account Tier](ACCOUNT_TIER.md) for response compatibility, tier display, and user refresh after subscription changes. Tier is never included in search requests.

## Workspace Result Selection

Related files:

- `src/modules/workspace/pages/WorkspacePage.tsx`
- `src/modules/workspace/components/WorkspaceSearchResults.tsx`
- `src/modules/workspace/api/chat.ts`
- `src/modules/market/api/marketData.ts`

Flow:

1. `USER` messages are rendered as user requests.
2. `ASSISTANT` messages are rendered as backend search responses.
3. `RUNNING` assistant messages keep one loading indicator with stage-specific copy immediately after the user request, switch the copy to similarity search when `inputPattern` becomes ready, and render the card below without a duplicate loading card.
4. SSE `chart-search` events replace the matching assistant message `contentJson` with `assistantContentJson`.
5. `NEEDS_INPUT` assistant messages render localized guidance from structured codes and normalized `missingFields` only.
6. `FAILED` assistant messages map `errorCode` to the active locale, while both `FAILED` and `NOT_FOUND` keep the input-pattern card visible when available.
7. `SUCCEEDED` assistant messages read the input pattern and results from `message.contentJson.inputPattern` and `message.contentJson.resultSet`.
8. The frontend shows up to 4 valid results as small chart cards.
8. Remaining results are shown in a collapsible text list.
9. A thin divider marks each completed assistant response as the end of a question-answer turn.
10. Clicking a card or text result navigates to `/charts` with the result `chartTarget` query params.

## Market Chart Viewer

Related files:

- `src/modules/market/pages/MarketChartPage.tsx`
- `src/modules/market/pages/MarketChartControls.tsx`
- `src/modules/market/model/useMarketCandles.ts`
- `src/modules/market/model/marketCandleCache.ts`
- `src/modules/market/components/MarketCandlestickChart.tsx`
- `src/modules/market/api/marketData.ts`

Path:

```text
/charts
```

Search-result deep link:

```text
/charts?listingId={listingId}&timeframe={timeframe}&startTime={startTime}&endTime={endTime}&highlightStartTime={highlightStartTime}&highlightEndTime={highlightEndTime}
```

Flow:

1. User enters from the header chart navigation or directly visits `/charts`.
2. `fetchMarketCatalog()` loads asset classes, exchanges, instrument types, symbols, timeframes, the server default listing, and each listing's trading status.
3. Initial selection follows URL `listingId`, server `defaultListingId`, then the first catalog symbol.
4. If query params include a supported `timeframe`, the page selects that timeframe.
5. If query params include a valid `startTime` and `endTime`, `fetchMarketCandles()` loads that exact range.
6. User can still choose asset class, exchange, instrument type, symbol, and timeframe manually.
7. Without an exact-range query, normal entry uses `fetchLatestMarketCandles()` to load the requested number of latest available OHLCV candles for the selected `listingId` and `timeframe`.
8. `MarketCandlestickChart` renders candles and selected overlay or lower-pane indicators with Lightweight Charts.
   - Price and volume scales overlay the plot at all viewport widths, with tick labels aligned to the right edge. Volume bars meet the lower baseline.
   - On mobile and coarse-pointer devices, dragging the right price axis vertically remains available for price-scale adjustment. Vertical chart-body drag stays reserved for page scrolling, time-axis drag and pane resizing remain disabled, and pinch zoom stays enabled.
9. Panning near a loaded edge calculates the shortage plus an off-screen buffer, requests at most 1,000 candles once, and merges the result into the chart.
10. The display window retains at most 5,000 candles; candles evicted from the opposite edge enter a 5,000-candle in-memory cache scoped to the current symbol and timeframe and are preferred on reverse pans.
    - Data arriving during a drag or touch gesture is applied only after the gesture and momentum have settled for 120ms. The chart preserves the viewport at application time, keeps only the latest pending update, and suppresses additional loading while that update is pending.
11. Unsupported and delisted symbols remain selectable for historical charts, with warning treatment in the symbol list and price summary.

Monthly `1M` and yearly `1y` candles are selectable when provided by the catalog. Timeframe units use Korean `초·분·시·일·주·월·년` or English `s·m·h·d·w·M·y`, while request codes remain unchanged. Calendar pagination follows UTC month/year boundaries and short histories display the available candles. Results may include forming candles; monthly/yearly intervals are not added to similarity search.

`highlightStartTime` and `highlightEndTime` are preserved in the URL contract for search-result navigation, but the chart highlight overlay is not rendered yet.

The detailed backend contract and remaining TODOs live in `DOCS/ko/market-data/MARKET_DATA_BACKEND_INTEGRATION_ko.md`.

## Account Page

Related files:

- `src/modules/account/pages/AccountPage.tsx`
- `src/modules/account/pages/AccountProfileForm.tsx`
- `src/modules/account/pages/AccountCountryCallingCodeDropdown.tsx`
- `src/modules/account/pages/accountPhoneNumber.ts`
- `src/modules/account/communityActivity/components/AccountCommunityActivity.tsx`
- `src/modules/account/communityActivity/model/useAccountCommunityActivity.ts`
- `src/modules/auth/api/auth.ts`
- `src/modules/community/api/community.ts`

Logged-out state:

- Login required message
- Google login button

Logged-in state:

- Read-only name and email
- Editable nickname and phone number
- Nickname cooldown and server validation feedback
- Country-aware phone validation through `libphonenumber-js`, stored as E.164
- Ten-item pages for authored, liked, and bookmarked community activity
- Exact-comment navigation from comment activity
- Identity verification, token balance, payment information, and payment history shown as currently unavailable

Profile updates send only changed fields to `PATCH /api/v1/auth/me`, then replace the global authenticated user with the response. Community tabs call the matching `/api/v1/community/me/*` endpoint. The account page does not call payment, subscription, or token-ledger APIs while those panels remain unavailable.

## Legal and Policy Pages

Related files:

- `src/modules/legal/pages/LegalPage.tsx`
- `src/modules/shell/components/BusinessFooter.tsx`
- `src/app/AppRoutes.tsx`

Paths:

```text
/legal
/terms
/privacy
/refund-policy
```

Structure:

- One `LegalPage` handles multiple URLs.
- `/terms` selects terms of service.
- `/privacy` selects privacy policy.
- `/refund-policy` selects refund policy.

Keep separate URLs for PG review and user accessibility.

The privacy officer contact uses `support@catchnexttrading.com`, matching footer support. The public footer links to TradingView and to `/licenses/lightweight-charts-LICENSE.txt` and `/licenses/lightweight-charts-NOTICE.txt` without authentication. See [Lightweight Charts attribution](../market-data/LIGHTWEIGHT_CHARTS_ATTRIBUTION.md).

## Toasts

Related files:

- `src/app/App.tsx`
- `src/shared/ui/ToastViewport.tsx`

Usage:

- `showToast(message, tone)`
- tone: `info`, `success`, `error`
- Automatically closes after 3.8 seconds.
- Clicking closes immediately.

## Analytics Events

Related files:

- `index.html`
- `src/shared/lib/analytics.ts`
- `src/app/App.tsx`
- `src/app/useApplicationSession.ts`
- `src/modules/auth/model/useAuthFlow.ts`
- `src/modules/workspace/model/useWorkspaceSearchFlow.ts`
- `DOCS/eng/ga/ANALYTICS_SETUP.md`
- `DOCS/ko/ga/ANALYTICS_SETUP_ko.md`

The frontend currently sends GTM-based events for `page_view`, login, logout, chart image selection, search start/success/failure, and identity-verification start.

The GA4 Measurement ID is managed in the GTM console, not in frontend source code.

On authenticated-user lookup, callback, and profile refresh, send `AuthUser.accountId` through a Google `set` command in the existing data layer. Clear User-ID on successful logout or session expiry; never substitute email or OAuth subject when the account ID is absent. Send nothing locally when `VITE_GTM_ID` is empty. Linking the same member across devices requires Blended or Observed reporting identity, and production collection must be verified separately after deployment.

For the detailed event specification, policy, setup status, and TODO list, see `DOCS/eng/ga/ANALYTICS_SETUP.md`.

## When Adding a New Feature

- If the feature touches multiple screens, add it to this flow document.
- If it introduces a new API, add it to the API contract document.
- If the user-facing flow affects policy, payment, or identity verification, keep it aligned with the PG review document.

## Binance USDⓈ-M Trading Journal

An authenticated user opens `/trading-journal` to review the read-only API connection and server-provided retention policy. `activeSyncId` restores the active run; otherwise `lastSyncId` restores the latest user-requested result. Separate `historyBackfill` reports older-history collection. A single progress strip summarizes completed windows, the current TRADE/INCOME/DEPOSIT/WITHDRAWAL step, and public errors without rendering one card per window. `PARTIALLY_COMPLETED` ends polling, shows a partial result, and refreshes connection, lists, and summaries. `historyBackfill.WAITING_QUOTA` shows the remaining windows and an automatic resume attempt in the user time zone, while Sync now remains available for recent trades. An active sync continues server-side after leaving the page. The summary-only period defaults to one month. Dated ranges are capped at three years and remain in `summaryFrom/summaryTo/summaryRange`; All keeps only `summaryRange=all` and calls `GET /summary` without date parameters. Neither selection changes list requests or pages. Positions and ledger events default to all history, request 10-item numeric pages, and keep independent `page/ledgerPage` state. A shared `historyDate` sends one browser-local day as exclusive `from/to` boundaries to both list APIs; filter or tab changes reset the affected page. Page buttons appear in groups of at most ten and out-of-range pages recover safely. Summary `deposits/withdrawals` use the labels `Futures wallet inflow/outflow` so they cannot be confused with actual crypto deposits and withdrawals, and the summary chart's right Y-axis represents cumulative net change in USDT, not prices. The detail route presents backend `actions` in chronological order and switches one shared chart to the selected action. The legacy fallback aggregates only compatible consecutive same-order runs, preserving the first `INITIAL_ENTRY` and keeping different-order adds and partial exits distinct. Initial-entry charts offer five timeframes, keep context and the entry candle vivid, then dim at most 120 following candles. If the final exit is inside that range, a second exact-price dot appears. Scale-in and partial-exit actions offer only 5m with up to 240 candles. A visible right price axis and coordinate-bound dots identify fill prices, while the legend retains exact timestamps and prices; missing fill candles never snap a dot onto stale history. `PROFIT`, `LOSS`, and `BREAKEVEN` mean only profit, loss, and breakeven, with no inferred liquidation. The ledger view explicitly states that Futures wallet transfers are not on-chain activity.

A sync in `WAITING_RATE_LIMIT` continues polling the same job every three seconds and announces automatic resume. Display `retryAt` only as the next attempt time, never as estimated completion. This waiting state is active for hiding new-sync actions and remains distinct from scheduled monthly history collection. Only failed older-history jobs expose a separate `POST /sync/history` retry.

The trading-journal market switcher keeps Futures selected. Spot is disabled as coming soon, with a notice that only futures trade history is available; it adds no Spot API request or URL state.

Unsafe permissions rejected on connection or sync start, or detected during a running sync, show the enabled Binance fields and the action to disable trading, withdrawal, and fund-transfer permissions before retrying. A failed or incomplete permission check is never presented as proof of safety; it prompts another attempt.

See the [trading journal frontend contract](../trading-journal/TRADING_JOURNAL_FRONTEND.md) for the confirmed API and fixture workflow.

## Admin User Management and Trading Journal Entitlement

1. An ADMIN user opens `/admin/users` from the user management card on `/admin`.
2. Search by email, nickname, or name and select a target from the server-paginated list. A raw user ID is never entered directly.
3. Review the search account tier, configured/effective journal tiers, and current retention limits separately. No configuration remains distinct from an explicit FREE.
4. Choose FREE or PAID, optional validity timestamps, and a source of at most 40 characters, then select the confirmation containing the target ID and email before saving.
5. Review the explicit success or failure state. PAID backfill and FREE downgrade or expiration pruning are applied asynchronously on the next trading-journal sync.

Statistics load independently of the list: recent 7/30-day login users, new users in the last 7 days, and all users. Login cards send inclusive `lastLoginFrom`/`lastLoginTo` bounds based on the selected statistics `asOf` to the server directory. Search and pagination retain those bounds, and changing the period resets to page 1. Directory totals come from list `totalItems`; statistics refresh does not shift the chosen period. Users appear in single table rows, with compact entitlement editing expanded directly below the selected row through `열기`/`접기` buttons. The editor has no redundant user cards and exposes saved metadata in a disclosure. Visible emails are capped at 30 characters including the ellipsis, with full values retained in tooltips and accessible names. User rows include status, registration/last-login times, and search/post/comment counts; no recent-activity tracking is added. All administrator screens are Korean-only.

See the [trading journal admin entitlement contract](../admin/TRADING_JOURNAL_ENTITLEMENT.md) for the detailed API and fixture workflow.

## Admin Monthly Gap Recovery

1. An ADMIN user opens `/admin` → Binance batch operations → Manual execution → Monthly gap recovery.
2. Select a past UTC month, markets, all/explicit symbols, and an optional reason; review the normalized scope.
3. Submit to `/api/v1/admin/batch/binance/historical-recovery/manual-requests`. HTTP 202 means the request was saved, not completed.
4. Shared daily/monthly history distinguishes launch requested, launcher disabled/failed, lock waiting, running, and normal/warning completion. An uncertain POST is not retried automatically; history is refreshed first.
5. Inspect the latest execution linked to the request and filter current tasks for the entire month by failure, incomplete source, market, or symbol. Execution metrics and the current monthly aggregate remain distinct.
6. Refresh status explicitly. After addressing the error, resubmitting the same scope lets the server preserve completed stages and resume incomplete work.

See the [batch dashboard guide (Korean)](../../ko/admin/binance-batch-dashboard_ko.md) for the detailed contract.

## Public landing navigation

- The public root (`/`) shows the chart-search landing. The trading-journal landing lives at `/trading-journal/intro`, while the former `/chart-search` path redirects to `/`. Text links under `Explore the service` connect the two pages.
- The shared header's Journal link still opens the working journal (`/trading-journal`). Its former Workspace link is only renamed to Chart search and keeps its `/workspace` destination and unauthenticated prompt.
- Landing calls to action open the working journal, where unauthenticated visitors see the existing login prompt.
- The journal landing presents capital flow and Futures wallet inflows/outflows, daily trade counts, position summaries, and chart-based review of initial entry, scale-in, and final exit. The capital chart and calendar are illustrative. Position and timeline previews overlay hypothetical fills on actual Binance USDⓈ-M ETH and BTC hourly candles; they are not account trades.
- The capital chart uses green plus circles for inflows and red minus circles for outflows. The calendar shows numeric trade counts, with green for profit days and red for loss days. The hero dashboard and example figures are not live account data.
- The capital chart contains four transfer circles, each with a persistent rectangular direction/amount callout above and beside it. On mobile, only the graphic scrolls horizontally.

## Chart-search landing navigation

The hero link scrolls and focuses the start of the story. The final CTA returns to the upload input while preserving the selected file and does not start a search.

Multiple cases support eight-second automatic rotation, mouse dragging, touch swiping, arrow keys, and page selection. Both ends wrap in the requested direction. Hover, focus, dragging, offscreen visibility, inactive tabs, and reduced-motion preferences stop automatic rotation. A single case has no duplicate slides or navigation buttons.

## Binance API key setup

The yellow API key setup guide link in the connection card opens the public `/trading-journal/setup-guide`. Official web/app screenshots explain creation and read-only permissions, then return visitors to `/trading-journal` registration. The backend encrypts each credential and never returns the Secret for display.

Until a connection object is confirmed, all history cards are dimmed and reject mouse and keyboard input. Summary, calendar, position, symbol, ledger, and wallet APIs are not called. Registration unlocks the cards and disconnection locks them again. The signed-in dropdown and mobile account menu have no journal shortcut; primary navigation still provides access.
