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
- `src/lib/analytics.ts`
- `src/App.tsx`
- `src/features/auth/useAuthFlow.ts`
- `src/features/search/useChartSearchFlow.ts`

## 2) Baseline Policy

- Event names use English `snake_case`.
- Do not send personally identifiable values such as user email, user name, file name, or OAuth subject to GA/GTM.
- Uploaded files are represented only by non-identifying values such as `file_type` and `file_size_bucket`.
- Payment, amount, and token events should be specified after the PG/payment policy is finalized.
- Do not infer events in the frontend when the frontend cannot know the truth reliably.
- Backend-dependent values such as sign-up completion should be sent only after the API response includes the required field.
- After changing GTM tag settings, verify event delivery through GTM Preview and GA4 DebugView.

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

GTM/GA4 setup status:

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

Completed setup:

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
- If analytics events continue to grow, split event types in `src/lib/analytics.ts` into domain-specific files.
- Add a deployment checklist item confirming that production secret `FRONTEND_PROD_ENV` includes `VITE_GTM_ID=GTM-54FBBFL8`.

## 7) Verification

Local code verification:

```bash
npm run build
npm run lint
```

Browser verification:

1. Connect to the site through GTM Preview.
2. Enter the home page and verify `page_view`.
3. Click the Google login button and verify `login_start`.
4. After the auth callback, verify `login_complete` or `login_failed`.
5. Upload an image and verify `chart_image_selected`.
6. Run a search and verify `chart_search_start`, `chart_search_success`, or `chart_search_failure`.
