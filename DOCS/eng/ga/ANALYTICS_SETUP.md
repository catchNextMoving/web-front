# ANALYTICS_SETUP

This document summarizes how the `catchnexttrading` frontend integrates GTM/GA4, which analytics events are currently implemented, which policies apply, and what still needs to be done.

## 1) Integration Method

The frontend sends analytics events to GA4 through Google Tag Manager.

```text
GTM Container ID: GTM-54FBBFL8
GA4 Measurement ID: G-VLVGD84Q8K
```

Only the GTM Container ID is stored in frontend environment variables.

```text
VITE_GTM_ID=GTM-54FBBFL8
```

The GA4 Measurement ID is not hardcoded in frontend source code. It is managed in the GTM console through the Google tag or GA4 tag configuration.

Related files:

- `index.html`
- `src/shared/lib/analytics.ts`
- `src/app/App.tsx`
- `src/modules/auth/model/useAuthFlow.ts`
- `src/modules/workspace/model/useWorkspaceSearchFlow.ts`

## 2) Baseline Policy

- Event names use English `snake_case`.
- Do not send personally identifiable values such as user email, user name, file name, or OAuth subject to GA/GTM.
- Uploaded files are represented only by non-identifying values such as `file_type` and `file_size_bucket`.
- Payment, amount, and token events should be specified after the PG/payment policy is finalized.
- Do not infer events in the frontend when the frontend cannot know the truth reliably.
- Backend-dependent values such as sign-up completion should be sent only after the API response includes the required field.
- After changing GTM tag settings, verify event delivery through GTM Preview and GA4 DebugView.

### Member identification: GA4 User-ID

- Map the permanent service `userId` from `/api/v1/auth/me` to the string `AuthUser.accountId`. Never substitute email, name, phone number, or OAuth `sub`. Omit User-ID when the value is absent or invalid. The server must serialize large numeric IDs as strings to avoid precision loss.
- On session restoration, auth callback, and profile refresh, queue the equivalent of `gtag('set', { user_id: accountId })` in the existing `window.dataLayer`. Use the Google `gtag` queue's `Arguments` format; do not load an additional Google script or add a measurement ID to the frontend.
- Set identity before the login-completion event and subsequent navigation. Clear an existing ID with actual `null` on successful logout, session expiry, or an anonymous response. Emit `logout_complete` after clearing. Preserve identity when the logout request fails.
- Skip repeated updates for the same ID. Check auth-state revisions so a response started before logout or expiry cannot restore a stale identity.
- When `VITE_GTM_ID` is empty, queue neither User-ID nor events. Preserve the disabled tracking in local `.env.local`.
- The initial page view can be anonymous while the member request is pending. Do not resend it just to attach an ID.
- Let the existing GTM Google tag use the global setting. Do not override `user_id` in tag settings or register it as an event parameter, user property, or custom dimension.
- In GA Admin → Data display → Reporting identity, use **Blended** or **Observed** to use User-ID in reports, not Device-based.
- This connects activity across browsers signed in with the same member ID. It does not reduce visit/event counts to one or retroactively merge all anonymous or pre-implementation activity. Internal-traffic exclusion is separate.

Reference: [Google's User-ID implementation guide](https://developers.google.com/analytics/devguides/collection/ga4/user-id).

## 3) Currently Implemented Events

### `page_view`

When it fires:

- Initial app entry
- SPA route changes

Parameters:

```text
page_location
page_path
page_title
```

GTM workspace configuration (distinct from the live publication status in section 5):

- Google tag automatic page views are not used to avoid duplicate page-view collection.
- Three GTM Data Layer Variables have been created.
  - `DLV - page_location` -> `page_location`
  - `DLV - page_path` -> `page_path`
  - `DLV - page_title` -> `page_title`
- A GTM Custom Event Trigger named `page_view` has been created.
- A separate GA4 Event tag sends the frontend-pushed `page_view` event to GA4.
- The GA4 Event tag maps the three DLV variables above as event parameters.

### `login_start`

When it fires:

- The user clicks the Google login button and starts the OAuth redirect.

Parameters:

```text
method: google
```

### `login_complete`

When it fires:

- `GET /api/v1/auth/me` returns user data successfully from `/auth/callback`.

Parameters:

```text
method
identity_verified
user_status
```

Note:

- The current implementation does not distinguish existing-user login from new-user sign-up completion.

### `login_failed`

When it fires:

- Login redirect fails
- User lookup fails after the auth callback
- User data is empty after the auth callback

Parameters:

```text
reason
```

### `logout_complete`

When it fires:

- Logout API succeeds

Parameters:

```text
none
```

### `chart_image_selected`

When it fires:

- The user selects or drag-and-drops a chart image.

Parameters:

```text
file_type
file_size_bucket
```

`file_size_bucket` values:

```text
under_1mb
1mb_to_4mb
4mb_to_8mb
over_8mb
```

### `chart_search_start`

When it fires:

- A similar-chart search request starts.

Parameters:

```text
file_type
file_size_bucket
has_prompt
```

### `chart_search_success`

When it fires:

- A similar-chart search request succeeds.

Parameters:

```text
result_count
top_similarity
```

### `chart_search_failure`

When it fires:

- A similar-chart search request fails.

Parameters:

```text
reason
```

### `chart_history_select`

When it fires:

- The user selects a previous search from the workspace.

Parameters:

```text
result_count
```

### `phone_verification_prompt_shown`

When it fires:

- The identity-verification prompt modal is shown after login.

Parameters:

```text
source
```

### `phone_verification_prompt_dismissed`

When it fires:

- The user closes the identity-verification prompt or chooses to do it later.

Parameters:

```text
none
```

### `phone_verification_start`

When it fires:

- The user clicks the identity-verification start button.

Parameters:

```text
source
```

## 4) Designed But Not Yet Implemented Events

### `sign_up_complete`

Purpose:

- Measure new-user sign-up completion.

Current status:

- The frontend only reads the `/me` response after `/auth/callback`.
- The current response is not enough to reliably distinguish a new sign-up from an existing-user login.

Required backend contract example:

```json
{
  "isNewUser": true,
  "provider": "google"
}
```

Alternatively, the auth callback can expose the following value through a response, query value, or session state.

```text
auth_result: sign_up | login
```

Planned parameters:

```text
method
```

### `phone_verification_start_failed`

Purpose:

- Measure identity-verification start API failures.

Status:

- Connect this event together with toast message cleanup.

### `purchase_start`

Purpose:

- Measure token purchase flow start.

Status:

- Add after the PortOne payment flow is finalized.

### `purchase_complete`

Purpose:

- Measure payment completion conversion.

Status:

- Add after the payment verification API and order/product model are finalized.

Note:

- Amount, product ID, currency, and order ID policies should be finalized together with PG, settlement, and privacy policies.

### `token_credit_granted`

Purpose:

- Measure token credits from identity-verification rewards, purchases, and operational grants.

Status:

- Add after the token ledger API is finalized.

## 5) GTM Setup Status

Console inspection on 2026-09-05:

- GA property `538469109` already uses **Blended** reporting identity. It supports User-ID, so it was left unchanged.
- GTM live version is **2 — GA4 기본 태그 추가**. It runs one Google tag targeting `G-VLVGD84Q8K` on `Initialization - All Pages`, with no separate `user_id` override. No tags were added or published for this User-ID implementation.
- Workspace 3 has six pre-existing unpublished changes: one Google tag modification and five additions for the page-view event tag, trigger, and variables. The page-view configuration below describes the workspace, not a completed production publication. These changes were neither modified nor published and require separate review.
- Internal/developer traffic filters were not changed during User-ID implementation. Later on 2026-09-05, the user confirmed the internal-traffic test results and requested activation: `Internal Traffic` was set to **Active**, while `Developer Traffic` remained **Testing**. This PR does not publish filter settings or existing GTM changes.

Page-view configuration prepared in the workspace:

1. Set up a Google tag or GA4 tag that targets `G-VLVGD84Q8K`.
2. Disable Google tag automatic page views or exclude them from GA4 delivery criteria to prevent duplicate collection.
3. Create Data Layer Variables for `page_location`, `page_path`, and `page_title`.
4. Create a `page_view` Custom Event Trigger.
5. Send the frontend-pushed `page_view` event to GA4 from a separate GA4 Event tag.
6. Map the following parameters on the `page_view` GA4 Event tag.

```text
page_location = {{DLV - page_location}}
page_path = {{DLV - page_path}}
page_title = {{DLV - page_title}}
```

Page-view duplicate prevention rule:

- If the GTM Google tag sends automatic page views, do not map the frontend `page_view` event to GA4 `page_view` again.
- To track SPA route changes accurately, use the frontend `page_view` event instead of GTM's default page-view behavior.
- Choose only one of these approaches as the production source of truth.

Remaining GTM setup:

- Connect `login_start`, `login_complete`, `login_failed`, and `logout_complete` to GA4 Event tags.
- Connect `chart_image_selected`, `chart_search_start`, `chart_search_success`, `chart_search_failure`, and `chart_history_select` to GA4 Event tags.
- Connect `phone_verification_prompt_shown`, `phone_verification_prompt_dismissed`, `phone_verification_start`, and `phone_verification_start_failed` to GA4 Event tags.
- Register required event parameters as GA4 custom dimensions or metrics.
- Verify each event name and parameter in GTM Preview mode and GA4 DebugView.

## 6) Development TODO

- Implement `sign_up_complete` after the backend auth response includes new-user status.
- Split search failure reasons more precisely after the search API is fully connected to the real backend.
- Add purchase and token events after the payment/token flows are finalized.
- If analytics events continue to grow, split event types in `src/shared/lib/analytics.ts` into domain-specific files.
- Add a deployment checklist item confirming that production secret `FRONTEND_PROD_ENV` includes `VITE_GTM_ID=GTM-54FBBFL8`.

## 7) Verification

Local code verification:

```bash
npm run build
npm run lint
npm run test:analytics
npm run test:account
```

Browser verification:

1. Connect to the site through GTM Preview.
2. Enter the home page and verify `page_view`.
3. Click the Google login button and verify `login_start`.
4. After the auth callback, verify `login_complete` or `login_failed`.
5. Upload an image and verify `chart_image_selected`.
6. Run a search and verify `chart_search_start`, `chart_search_success`, or `chart_search_failure`.

Post-deployment User-ID verification:

1. Keep production tracking disabled locally and use the automated tests above to verify command ordering, identity clearing, stale responses, and the tracking-disabled guard.
2. Verify that the actual `/auth/me` response includes the permanent service `userId`. If absent, extend the backend contract; do not substitute personal information.
3. In GTM Preview, verify that the User-ID setting is processed before navigation events after login and that the GA collection request's `uid` contains the member ID. Requests after logout must not contain the previous `uid`.
4. Sign into the same account in a different browser and verify the same `uid`. Different accounts must use different IDs.
5. After GA processing, use the built-in Signed in with user ID dimension or User Explorer to validate collection. Do not create a custom dimension to expose raw IDs.
6. Verify from a separate test network that is not excluded as internal traffic. Keep the internal-traffic filter active and the developer-traffic filter in testing until separately validated. Do not re-enable production GA tracking locally or enable debug mode for every visitor.

Code verification does not replace live collection verification. Do not consider production User-ID complete before deployment.
