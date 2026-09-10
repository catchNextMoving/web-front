# Account Tier

## Response and State

`GET /api/v1/auth/me` and `PATCH /api/v1/auth/me` return `accountTier` as `FREE` or `PAID`.
`src/modules/auth/api/auth.ts` normalizes it into required `AuthUser.accountTier`, defaulting missing legacy fields and unknown values to `FREE`. Login, session restoration, profile updates, and user refresh use the same mapping.

- Administrator permissions continue to use `role`. `PAID` does not grant administrator access.
- Tier comes exclusively from the server's `accountTier`. Never infer it from role, token balance, or subscription status.
- Account profile and pricing screens display localized Korean/English tier labels. Tier is not editable in the profile.
- Profile PATCH sends only `nickname` and `phoneNumber`. Search requests do not send tier; the main server resolves it when accepting a search.

## Refresh After Subscription Changes

`src/modules/payment/model/subscriptionActions.ts` awaits user refresh after successful subscription mutations.

| Action | Behavior |
| --- | --- |
| Subscription payment window or redirect completion | `startSubscriptionAndRefresh` starts the subscription, clears pending billing data, and refreshes the user |
| Cancellation | `cancelSubscriptionAndRefresh` is prepared; cancellation alone never sets tier to Free |
| Plan change | `changeSubscriptionPlanAndRefresh` is prepared; current or scheduled plans never determine tier locally |

Cancellation/plan-change UI and account payment panels remain disabled. Future UI activation must use these shared actions. The server can return `PAID` after cancellation while the access period remains active.
Refresh failures propagate to callers without automatically retrying the subscription mutation. Existing user refresh after one-time payments remains intact.

## Scope

Search request, result, and SSE contracts remain unchanged. UI restrictions for complex natural-language requests and upgrade guidance await the search server's finalized error contract.
Coverage lives in auth API, login, profile tests and `scripts/payment/subscription-account-tier.test.tsx`. Tests do not execute real payments.
