# FRONTEND_ARCHITECTURE

This document explains the runtime structure, routing, state ownership, API boundaries, and extension rules for `web-frontend`.

## Overall Structure

The frontend is a React + TypeScript + Vite single-page application.

```text
src
|-- components          Shared UI components
|-- i18n                User-facing messages
|-- lib/api             Backend API clients
|-- pages               Route-level screens
|-- utils               Pure utilities such as formatting
|-- App.tsx             App composition, routing, top-level state
|-- App.css             Minimal global utilities
|-- App.module.css      App-owned styles
|-- index.css           Reset, CSS variables, global base styles
`-- types.ts            Shared app types
```

## App Entry

`src/main.tsx` mounts the React app into `#root`. If app-level providers are introduced later, place them either here or at the top of `App.tsx`.

There is currently no global state management library. Most top-level state is owned by `src/App.tsx`.

## Routing

The app currently does not use React Router. It uses `window.history.pushState()` and `popstate` directly.

Routing is defined in:

- `Page` in `src/types.ts`
- `pageFromPath()` in `src/App.tsx`
- `pathFromPage()` in `src/App.tsx`
- The conditional rendering block in `src/App.tsx`

Current major paths:

```text
/                      home
/workspace             workspace
/account               account
/auth/callback         authCallback
/legal                 legal
/terms                 terms
/privacy               privacy
/refund-policy         refundPolicy
```

When adding a new screen, update all four routing points. If route nesting or route growth becomes significant, consider adopting React Router.

## SPA Server Fallback

Users must be able to visit or refresh frontend paths such as `/terms` and `/account` directly.

The production server or Nginx should return `index.html` for frontend paths that do not map to static files.

Example:

```nginx
try_files $uri $uri/ /index.html;
```

Backend API paths such as `/api/...` should not be handled by the SPA fallback.

## State Ownership

`App.tsx` currently owns:

- Current page
- Authenticated user
- Toast message
- Identity verification prompt visibility
- Uploaded chart image and preview URL
- Search request state
- Search response and selected result
- Workspace search history

Rules:

- State shared by multiple pages belongs in `App.tsx`.
- State used only by one screen belongs in that page component.
- If backend response caching and revalidation become important, consider React Query or a similar tool.
- Long flows such as payments and identity verification should be split into hooks or feature modules.

## API Boundary

API calls live in domain files under `src/lib/api`.

Current files:

- `auth.ts`: login URL, current user, logout, temporary identity verification start
- `search.ts`: chart similarity search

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
- Start analysis
- Business footer

### `WorkspacePage`

- Search history
- Current image and prompt input
- Analysis summary
- Similar result list and selected detail

### `AccountPage`

- Logged-out state
- Profile information
- Identity verification status
- Token balance
- Placeholder areas for payment and token usage history

### `LegalPage`

- Terms of service
- Privacy policy
- Refund policy
- Handles `/terms`, `/privacy`, and `/refund-policy` with one shared screen

## Shared Component Responsibilities

- `AppHeader`: brand, navigation, login/logout, locale switcher
- `BusinessFooter`: business information, legal/policy links, support link
- `PhoneVerificationPromptModal`: post-login identity verification prompt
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

There is no `features` directory yet. While the app is still small, keep using `pages`, `components`, and `lib/api`.

## Pre-Work Checklist

- For a new screen, did you update `Page`, `pageFromPath()`, and `pathFromPage()`?
- For a new API, did you add typed functions under `src/lib/api`?
- For new styles, did you create a neighboring `*.module.css` file?
- For user-facing copy, should it go into i18n?
- For direct URL access, does the deployment fallback support the route?
