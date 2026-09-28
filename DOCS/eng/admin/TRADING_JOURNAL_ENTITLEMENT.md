# Trading Journal Admin Entitlement Frontend

## Screen and Access

- An ADMIN user opens `/admin/users` from the trading-journal entitlement card on `/admin`.
- A non-admin user cannot access `/admin/users`.
- `VITE_ADMIN_USERS_FIXTURES=true` is only for local UI validation. It does not grant real administrator access.

## User Search

Operators do not enter a raw user ID. The page calls `GET /api/v1/admin/users?query=&page=1&size=20`, searches email, nickname, and name, and requires selecting a user from the server-paginated result list. The list displays `searchAccountTier` and `effectiveJournalTier` as separate values.

After selection, the page shows the target user ID and email together. Before saving, the operator must select a confirmation checkbox containing the same identity. Changing the query, page, or selected user clears that confirmation.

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
