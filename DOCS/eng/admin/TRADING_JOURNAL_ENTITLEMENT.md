# Trading Journal Admin Entitlement Frontend

## Screen and Access

- An ADMIN user opens `/admin/users` from the user management card on `/admin`.
- A non-admin user cannot access `/admin/users`.
- `VITE_ADMIN_USERS_FIXTURES=true` is only for local UI validation. It does not grant real administrator access.

## Global Statistics and User Information

The directory independently calls `GET /api/v1/admin/users/statistics` and displays four Korean cards: recent 7-day login users (`loginUserCountLast7Days`), recent 30-day login users (`loginUserCountLast30Days`), new users in the last 7 days (`newUserCountLast7Days`), and all users (`totalUserCount`). `asOf` is the server snapshot time and is displayed in Asia/Seoul. Search and pagination do not filter these statistics; administrator, test, dormant, suspended, and deleted accounts are included. Login counts describe distinct accounts based on their last login, not visits or activity during a session. No recent-activity tracking is added.

Statistics loading, retry, failure, and refresh are independent of the directory. A failed statistics request does not prevent search or entitlement management; a failed list does not hide statistics. All-zero statistics are valid results.

User rows also show `status`, `createdAt`, `lastLoginAt`, `searchRequestCount`, `communityPostCount`, and `communityCommentCount`. Timestamps use Korean time, null timestamps show `—`, and unused services show 0. Search counts include all stored request statuses and deleted chat threads, excluding calls rejected before storage and result/SSE reads. Post/comment counts exclude deleted records; comments on deleted posts are excluded too. Counts reflect remaining records without a period filter.

The backend contract is Weasel's `DOCS/ko/user/admin-user-directory_ko.md`. Search and journal tiers remain separate, and existing entitlement GET/PUT contracts are retained.

All current and future administrator screens are Korean-only, including admin navigation, access guidance, and batch dashboards. Maintain one Korean keyed catalogue; English admin translations are unnecessary. App registers the same catalogue for both locales for Translator compatibility and supplies Korean chrome without changing the public product locale preference. Admin headers hide locale switching. See [administrator language policy](../../ko/admin/admin-ui-policy_ko.md).

## User Search

Operators do not enter a raw user ID. The page calls `GET /api/v1/admin/users?query=&page=1&size=20`, searches email, nickname, and name, and requires selecting a user from the server-paginated result list. The list displays `searchAccountTier` and `effectiveJournalTier` as separate values.

Each user appears in one table row. Narrow screens can scroll the directory horizontally, with the management button pinned on the right and labeled only `열기` (open) / `접기` (close). Clicking that button expands the entitlement detail and form immediately below its user row; clicking again collapses it. Selecting another user replaces the expanded detail. There is no separate right-side detail panel.

The inline editor removes redundant identity cards. Configured/effective tiers and server limits appear as compact summaries, followed by a horizontal tier/start/end/source form and a confirmation/save row. Narrow screens stack fields vertically, and the editor follows the visible directory width. A disclosure labeled `적용 내역 및 보존 정책` reveals saved dates, source, administrator/time metadata, and the full retention policy.

Visible emails in rows and confirmation text are limited to 30 characters including the ellipsis. Tooltips and accessible names retain the full email; the original email and target user ID remain intact. The page shows the target user ID and email together before saving. Before saving, the operator must select a confirmation checkbox containing the same identity. Changing the query, page, or selected user clears that confirmation.

## Recent Login User Directory

Use the top recent 7-day/30-day login cards to filter the existing table. The rightmost `전체 유저` card clears the period and search query and opens the first page of all users. Highlight the selected card. The search section has no separate period/reset box.

The new-user card shows its count and `가입 기간 필터 필요` guidance only. The current directory has no registration-period filter, so it cannot accurately return that complete cohort. Do not filter just the current page by `createdAt` or collect every account page. A backend registration-period contract covering list rows, totals, and pagination is required.

Pass `lastLoginFrom` and `lastLoginTo` to `GET /api/v1/admin/users`. Use the statistics `asOf` at selection as the inclusive end, and exactly 7 or 30 UTC days earlier as the inclusive start, preserving the server's fractional-second precision. Search and period conditions are combined with AND. Do not filter just the current page in the browser or collect every account page.

Persist `loginPeriod`, `lastLoginFrom`, and `lastLoginTo` in the URL. Selecting a login period or submitting a search resets to page 1 and clears the entitlement target while combining search and period. The all-users card clears query, period, and target together. Pagination, list retry, and reload retain the same bounds. Statistics refresh keeps the chosen range and directory unchanged; selecting a card again starts a new first-page query using the new `asOf`. Abort superseded list requests and discard late responses.

Use list `totalItems` and `totalPages`, including 0 for an empty result, rather than the card count. Fixed bounds are not a historical database snapshot: updated last-login times can change directory totals after statistics were fetched. Usage counts remain the user's cumulative records and are not limited to the selected login period. No activity tracking is added.

## Trading Journal Entitlement

- Read: `GET /api/v1/admin/trading-journal/users/{userId}/entitlement`
- Update: `PUT /api/v1/admin/trading-journal/users/{userId}/entitlement`
- Editable fields: `tier`, `validFrom`, `validUntil`, and `source`
- `source` is limited to 40 characters.
- When present, `validUntil` must be later than `validFrom`.
- Duplicate submissions are blocked while saving, and the page shows success and failure states.

`configuredTier=null` means no explicit configuration and is distinct from an explicit `FREE`. An ADMIN user may have an effective PAID tier regardless of the configured value, so both `configuredTier` and `effectiveJournalTier` are displayed. Search tier and trading-journal tier are also separate contracts; the frontend does not infer either from the other.

## Application Timing

Saving an entitlement does not synchronously rebuild existing data. History, fill, and financial-event limits are displayed directly from the entitlement response's `limits`; the UI does not claim that FREE and PAID share fixed limits. Data outside that range or over those limits is pruned on the next trading-journal sync. The admin page states this asynchronous policy explicitly.

## Change Validation

- `npm run typecheck`
- `npm run test:admin:users`
- `npm run test:admin`
- `npm run test:architecture`
- `npm run lint`
- `npm run build`
