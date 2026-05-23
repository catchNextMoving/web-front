# FRONTEND_FEATURE_FLOWS

This document describes the current frontend user flows and the code locations involved.

## Google Login

Related files:

- `src/App.tsx`
- `src/components/AppHeader.tsx`
- `src/features/auth/useAuthFlow.ts`
- `src/lib/api/auth.ts`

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

- `src/App.tsx`
- `src/AppRoutes.tsx`
- `src/features/auth/useAuthFlow.ts`
- `src/lib/api/auth.ts`

Flow:

1. User lands on `/auth/callback`.
2. React Router renders the `/auth/callback` route.
3. `useAuthFlow()` resolves the current page as `authCallback` and calls `getCurrentUser()`.
4. On success, `authUser` is updated.
5. If the user is eligible, `PhoneVerificationPromptModal` is shown.
6. `useNavigate('/', { replace: true })` replaces the URL with `/` and returns to home.

On failure:

- Show login failure toast.
- Return to home.

## Current User

Related file:

- `src/lib/api/auth.ts`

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

- `src/features/auth/useAuthFlow.ts`
- `src/lib/api/auth.ts`

API:

```text
POST /api/v1/auth/logout
```

On success:

- Set `authUser` to `null`.
- Close the identity verification prompt.

## Identity Verification Prompt

Related files:

- `src/features/auth/useAuthFlow.ts`
- `src/components/PhoneVerificationPromptModal.tsx`
- `src/lib/api/auth.ts`

Display conditions:

- User is logged in.
- `identityVerified` is false.
- There is no per-user localStorage prompt record.

localStorage key:

```text
catchnexttrading:phone-verification-prompt-seen:{userId}
```

Current start API:

```text
POST /api/v1/auth/phone-verification/start
```

Future PortOne flow:

```text
prepare API -> PortOne SDK -> complete API -> refetch /me
```

See `DOCS/ko/payment/PORTONE_INTEGRATION_TODO_ko.md` for the detailed implementation checklist.

## Chart Upload and Search

Related files:

- `src/pages/HomePage.tsx`
- `src/pages/WorkspacePage.tsx`
- `src/features/search/useChartSearchFlow.ts`
- `src/lib/api/search.ts`

Flow:

1. User selects or drags a chart image on home.
2. `useChartSearchFlow()` stores the file and preview URL.
3. User starts analysis.
4. App navigates to `/workspace`.
5. `runSearch()` in `useChartSearchFlow()` calls `searchSimilarChartPatterns()`.
6. Response is stored in `response`, `selectedResultId`, and `searchHistory`.
7. Workspace renders the summary, result list, and selected detail.

Allowed upload types:

```ts
image/png
image/jpeg
image/webp
```

## Workspace Result Selection

Related files:

- `src/pages/WorkspacePage.tsx`
- `src/components/Summary.tsx`

Flow:

1. After a successful search, `response.results` is shown.
2. The first result is selected by default.
3. Clicking a result updates `selectedResultId`.
4. The selected detail shows forward return, max drawdown, direction, and notes.

## Market Chart Viewer

Related files:

- `src/pages/MarketChartPage.tsx`
- `src/components/MarketCandlestickChart.tsx`
- `src/lib/api/marketData.ts`

Path:

```text
/charts
```

Flow:

1. User enters from the header chart navigation or directly visits `/charts`.
2. `fetchMarketCatalog()` loads supported asset classes, exchanges, instrument types, symbols, and timeframes.
3. User chooses asset class, exchange, instrument type, symbol, timeframe, and range size.
4. `fetchMarketCandles()` queries OHLCV candles for the selected `listingId`, `timeframe`, `startTime`, and `endTime`.
5. `MarketCandlestickChart` renders candles, volume, and the 20 moving average with Lightweight Charts.
6. Panning near the loaded range edges requests older or newer candle ranges and merges them into the chart.

The detailed backend contract and remaining TODOs live in `DOCS/ko/market-data/MARKET_DATA_BACKEND_INTEGRATION_ko.md`.

## Account Page

Related files:

- `src/pages/AccountPage.tsx`
- `src/lib/api/auth.ts`

Logged-out state:

- Login required message
- Google login button

Logged-in state:

- User name, email, and status
- Identity verification status
- Token balance
- Payment placeholder
- Token usage placeholder

Once payment/token APIs are finalized, connect product selection, payment history, and token ledger around `AccountPage`.

## Legal and Policy Pages

Related files:

- `src/pages/LegalPage.tsx`
- `src/components/BusinessFooter.tsx`
- `src/AppRoutes.tsx`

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

## Toasts

Related files:

- `src/App.tsx`
- `src/components/ToastViewport.tsx`

Usage:

- `showToast(message, tone)`
- tone: `info`, `success`, `error`
- Automatically closes after 3.8 seconds.
- Clicking closes immediately.

## Analytics Events

Related files:

- `index.html`
- `src/lib/analytics.ts`
- `src/App.tsx`
- `src/features/auth/useAuthFlow.ts`
- `src/features/search/useChartSearchFlow.ts`
- `DOCS/eng/ga/ANALYTICS_SETUP.md`
- `DOCS/ko/ga/ANALYTICS_SETUP_ko.md`

The frontend currently sends GTM-based events for `page_view`, login, logout, chart image selection, search start/success/failure, and identity-verification start.

The GA4 Measurement ID is managed in the GTM console, not in frontend source code.

For the detailed event specification, policy, setup status, and TODO list, see `DOCS/eng/ga/ANALYTICS_SETUP.md`.

## When Adding a New Feature

- If the feature touches multiple screens, add it to this flow document.
- If it introduces a new API, add it to the API contract document.
- If the user-facing flow affects policy, payment, or identity verification, keep it aligned with the PG review document.
