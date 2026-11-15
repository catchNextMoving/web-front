# Binance USDⓈ-M Trading Journal Frontend

## Status

- Frontend implementation: complete for the currently confirmed contract
- Backend source of truth: controller/response DTOs and `DOCS/eng/trading-journal/frontend-api.md` in the Weasel repository
- Search/analysis dependency: none
- Charts: existing `lightweight-charts`; no new dependency

Use `VITE_TRADING_JOURNAL_FIXTURES=true` only to exercise the flow without the backend. Never enable it in production.

## Retained totals and period trade statistics

The existing journal-tier card displays `current retained count / limit` for fills and financial records. Counts come from `storedFills` and `storedFinancialEvents` (futures income ledger plus actual Wallet deposits/withdrawals); limits come from `limits.maxFills/maxLedgerEvents`. These current totals are independent of period, symbol, and hidden filters, and are distinct from each sync job's `imported*` counts. Connection responses initialize the display; sync start, restoration, and polling responses update available counts. Connection reloads after completion, partial completion, or failure reflect retention cleanup. Values above policy limits remain visible. Older responses without current counts display the existing limits alone. The financial-record item provides a tooltip explaining its scope.

Trade statistics sit between the financial metrics and cumulative chart below the period controls. On desktop, three cards for all, long, and short trades sit in one row at the same height as the financial-summary row. Each card combines its trade count and win rate; narrow screens stack the cards vertically. Each rate has a small pie showing the winning proportion in a direction-specific color and the remainder in a neutral color. Instead of a separate information icon, the title matches the financial-summary heading's typography and width and opens a tooltip on hover or keyboard focus with methodology, empty-period guidance, and incomplete-fee notes. Counts and win rates come directly from `/summary`'s `tradeStatistics.total/longTrades/shortTrades` and follow all period selections. One trade means one position fully closed in `[from,to)`; open positions are excluded. Statistics include hidden and important trades and remain independent of list symbol, direction, and outcome filters. Lists use opening time, so their counts can differ. Wins and losses use `netPnl` after fees and funding, with break-even trades included in the win-rate denominator.

Server `winRate` values are percentages from 0 to 100 and are not multiplied again. Empty groups show count `0` and rate `—`; groups with trades but no wins show `0%`. A nonzero `incompleteFinancialTradeCount` displays a notice about fees paid in another asset. During period refresh, previous trade values become `—`; errors offer a retry. Older summaries without `tradeStatistics` omit this section. Actual data requires deployment of the backend retained-count and trade-statistics contract.

Each count shows the group's `winningTradeCount/losingTradeCount` alongside it as `nW / mL`. Break-even trades belong to total counts and win-rate denominators but are not added to wins or losses. Previous win/loss counts are hidden during period refresh. The title uses a single custom tooltip without a duplicate browser-native `title` tooltip.

## Routes and ownership

- `/`: public chart-search landing
- `/chart-search`: redirects to `/`
- `/trading-journal/intro`: public journal landing with capital-flow/trade-count graphics and hypothetical trade scenarios over actual ETH and BTC hourly candles; CTA opens `/trading-journal`
- `/trading-journal/setup-guide`: public Binance API key setup guide, reached through a yellow text link in the connection card
- `/trading-journal`: connection/sync, current retained counts and limits, period financial/trade statistics, annual trade calendar, compact/detailed position lists, symbol P&L, ledger, and wallet pages
- `/trading-journal/:episodeId`: important/hidden state, memo, order-based action navigator, and one shared selected-action chart
- `src/modules/trading-journal/api`: confirmed wire DTOs, adapter, HTTP/fixture clients
- `src/modules/trading-journal/model`: separate connection/sync, summary, position/hidden-group, and ledger/wallet hooks with mutations
- `src/modules/trading-journal/components`: candle/cumulative charts, landing illustrations, Binance-candle hypothetical trade UI, and responsive styles
- `src/modules/trading-journal/pages`: route composition and URL state

The landing stores 2026-09-22–24 closed ETHUSDT and BTCUSDT hourly candles from Binance USDⓈ-M `/fapi/v1/klines` as static data. Entry, scale-in, and final-exit markers use the selected candles' closing prices and times as hypothetical fills; quantities and P&L are also hypothetical. Sample fees use a fixed 0.04% rate. The landing makes no runtime Binance request and shows no account trades.

The landing capital-flow illustration contains four transfer circles (two inflows and two outflows), each with a persistent rectangular direction/amount callout above and beside it. Illustrative inflows total +7,640 USDT and outflows total −5,920 USDT, matching the metric cards. On mobile, the plot scrolls horizontally to keep the callouts readable.

The overview's market tabs currently keep Futures selected and show Spot as disabled and coming soon. Connection, summary, calendar, and lists all remain under the Futures panel; there is no Spot API request or URL state yet. A localized notice explains that only futures trade history is currently available.

## API key guidance and history access

The connection card states that both the API Key and API Secret are stored encrypted and that the registered Secret is not shown again in the UI or API responses. This reflects the backend's AES-GCM implementation for both values. The frontend does not persist credentials in browser storage.

The public guide switches between web and app paths using six official Binance screenshots, covering System generated (HMAC), security checks, read-only permissions, and service registration. It identifies the source, guide update date, verification date, and possible UI differences. It does not describe these as freshly captured app screens. Original asset URLs are recorded in `public/images/binance-api-guide/README.md`.

Summary, calendar, positions, symbol P&L, ledger, and wallet requests start only after `GET /connection` succeeds with a connection object. Pending, unregistered, and failed connection checks lock and dim all history cards with a disabled fieldset and `inert`. The yellow notice remains outside the inert area for assistive technology. Registration unlocks the cards; disconnection locks them again and hides cached positions and calendar data. Unregistered views show registration guidance rather than history errors. The calendar refreshes with other data after a sync settles.

## Confirmed API

All endpoints are under `/api/v1/trading-journal` and use the authenticated session and SPA CSRF contract.

| Method | Path | Frontend behavior |
| --- | --- | --- |
| `POST` | `/connection` | Connect API credentials, then start the initial sync |
| `GET` | `/connection` | Show fingerprint/state/last sync and restore `activeSyncId/lastSyncId`, plus separate `historyBackfill`, `journalTier`, `limits`, and `storedFills/storedFinancialEvents` |
| `DELETE` | `/connection` | Destroy credentials while retaining imported data and memos |
| `POST` | `/sync` | Start a recent sync (`202`); do not resume monthly waiting history |
| `POST` | `/sync/history` | Explicitly retry failed history collection |
| `GET` | `/sync/{syncId}` | Poll every three seconds while queued/running/rate-limit waiting; show `PARTIALLY_COMPLETED` as a terminal partial result; update available retained counts |
| `GET` | `/episodes?page=1&size=10&from=&to=&symbol=&positionSide=&outcome=&important=&visibility=&includePreview=` | Numeric position page; compact mode omits preview, detailed mode sends `includePreview=true` for up to 120 preview candles |
| `GET` | `/episodes/calendar?year=&groupTimeZone=&symbol=&positionSide=&outcome=&important=&visibility=` | Annual counts, P&L by asset, and server-provided `fromEpochMs/toEpochMs` for day selection |
| `GET` | `/episodes?from=&to=&limit=10&cursor=&...&visibility=HIDDEN` | Legacy cursor list for hidden episodes inside one date/week group; never mixed with numeric `page/size` |
| `GET` | `/episodes/hidden-counts?...&groupTimeZone=` | Count hidden episodes by entry date in the browser IANA timezone under the active filters |
| `GET` | `/episodes/{id}?includeEventCharts=false` | Original fills and presentation-action charts, without raw event charts |
| `PATCH` | `/episodes/{id}` | Partially update independent `important`/`hidden` flags and receive important usage |
| `PATCH` | `/episodes/{id}/memo` | `{"memo":"..."}`, up to 4,000 characters, success `204` |
| `GET` | `/summary?from={epochMs}&to={epochMs}` | Dated financial totals, daily cumulative series, and all/long/short `tradeStatistics` |
| `GET` | `/summary` | Financial totals, daily cumulative series, and all/long/short `tradeStatistics` for all retained data |
| `GET` | `/summary/symbols` | Gross profit, gross loss, and net P&L by symbol and P&L asset across retained closed episodes |
| `GET` | `/ledger?page=1&size=10&from=&to=&eventType=` | Numeric ledger page; `from/to` are sent only for `historyDate` |
| `GET` | `/wallet-transactions?page=1&size=10&from=&to=&direction=` | Numeric deposit/withdrawal page; address fields are absent from the response and UI |

When `POST /connection` or `POST /sync` returns `422 BINANCE_API_KEY_UNSAFE_PERMISSIONS`, show the enabled Binance permission field names from `details.enabledPermissions` and tell the user to disable trading, withdrawal, and fund-transfer permissions before retrying. A running job can instead return `FAILED` from `GET /sync/{syncId}` with the same `errorCode` and top-level `enabledPermissions`; prioritize the same guidance over a generic window error. `BINANCE_API_KEY_PERMISSION_CHECK_FAILED` and `BINANCE_API_KEY_PERMISSIONS_INVALID` do not confirm that the key is safe: say verification failed and prompt a retry. Unknown errors retain the generic guidance.

Display-state changes send only `{"important":boolean}` or `{"hidden":boolean}` to `PATCH /episodes/{id}`. The shared session transport applies `credentials: include` and the `X-XSRF-TOKEN` header from the `XSRF-TOKEN` cookie. A success response must include `episodeId`, final `important`/`hidden`, and `importantUsage`; the free important-trade limit must use `409 TRADING_IMPORTANT_EPISODE_LIMIT_EXCEEDED`.

The summary period defaults to one month and offers 1/3/6-month, 1/3-year, and All presets plus a custom range. Dated selections use `summaryFrom`, `summaryTo`, and `summaryRange` URL state, and a custom range cannot exceed three years. The UI presents the end date as inclusive; the summary request converts the start date to UTC midnight and the end date to the following UTC midnight as an exclusive epoch-millisecond boundary. All keeps only `summaryRange=all`, clears the date inputs, and calls `GET /summary` without `from/to`. The server selects the full range under the current account retention policy; this does not collect historical data that has not yet been synchronized. This selection affects only the summary, never list requests or list pages.

The period controls and period summary share one card. Presets update the visible start/end inputs, URL-only period changes do not scroll the page, and a summary refresh retains the previous summary until replacement data arrives. The cumulative-change chart fills its available card width; its title, range endpoints, and right USDT axis are inside the SVG. Pointer and keyboard focus select a nearest data point and show its date and cumulative value. Daily deposits and withdrawals remain separate green/red markers instead of being netted; both markers and amounts are shown when they occur on the same day.

Positions, ledger events, and actual deposits/withdrawals default to all history and use independent `page`, `ledgerPage`, and `walletPage` URL state with 10 items per request. Only the active tab's list is requested; returning to a tab refetches its list. The UI consumes non-null `items,page,size,totalItems,totalPages,hasPrevious,hasNext`, groups page buttons as `1–10`, `11–20`, and recovers the server's out-of-range requested page to the last valid page or page 1. A tab or list-filter change resets only the affected list page. Numeric-page requests never send cursor/limit.

`historyDate` is a trade-history date filter independent of the summary range. The annual calendar stays above every tab. Selecting a position day sends the calendar response's exclusive `fromEpochMs/toEpochMs` to `/episodes`. It shows all weekdays, trade counts, sign-colored daily net P&L, and an immediate hover detail; amounts in different P&L assets are never summed into a fabricated total. Switching to another tab clears the selected day. Ledger and wallet date inputs use exclusive browser-local midnight-to-next-midnight `from/to` ranges. Applying or clearing a date resets the affected list page to 1. Position `symbol`, `positionSide(BOTH|LONG|SHORT)`, and `outcome(PROFIT|LOSS|BREAKEVEN)`, ledger `eventType(FUNDING_FEE|FUTURES_WALLET_TRANSFER|OTHER)`, and wallet `direction(DEPOSIT|WITHDRAWAL)` are URL state.

Position view mode is stored as `episodeMode`: normal uses `visibility=VISIBLE`, important-only uses `important=true&visibility=VISIBLE`, and hidden uses `visibility=HIDDEN`. Changing mode resets the position page. Independent icon-only star and eye buttons toggle important/hidden state; both provide accessible labels, tooltips, and `aria-pressed` while stopping card navigation. Each episode blocks repeated mutations while pending, updates optimistically, rolls back on failure, and distinguishes the free-plan `409 TRADING_IMPORTANT_EPISODE_LIMIT_EXCEEDED` from transport failures. A success refreshes the active page, calendar, and hidden counts, after which the existing out-of-range page correction handles a removed last card.

Candle preview cards use a solid background. The three horizontal grid lines belong only to the SVG plot; no repeating background lines are layered across the card.

`episodeView` preserves compact/detailed mode in the URL so returning from an episode detail restores the former list view. Both modes use `/episodes`, show total entry notional (`entryNotional`), and derive Long/Short from `direction`, not `positionSide`. Compact mode presents notional, entry/exit times, entry/exit prices, and Net P&L in that order. Detailed mode shows the server's up-to-120-candle preview with its `5m/1h/4h/1d/1w` timeframe. Open episodes show `-` for exit, exit price, and final P&L. Holding duration is calculated from entry and exit timestamps in the frontend: seconds below one hour, minutes from one hour, and days rounded to one decimal place from one day. A card opens its detail route directly by pointer, Enter, or Space; its flag controls stop that navigation. Open episodes show an `Unrealized` badge, and cards use the entry timestamp for their date group.

The position episode list shows numeric pages in groups of ten. Previous and Next jump to the first page of the adjacent group, so Next from page 12 or 18 opens page 21. The << and >> controls jump to the first and last page. Ledger and wallet lists retain single-page navigation. This uses the existing server page, size, and totalPages response without an API change.

The browser's `Intl.DateTimeFormat().resolvedOptions().timeZone` is the single position-group timezone, with `Asia/Seoul` as fallback. Selected-date `from/to`, card/group `openedAt`, detail entry/exit times, action and chart-marker exact times, `hidden-counts.groupTimeZone`, and date/week cursor ranges all use that zone. DST boundaries convert the next local calendar midnight instead of adding a fixed 24 hours. Daily hidden counts aggregate into Monday-based week keys.

Date/week footers load hidden episodes ten at a time through the legacy cursor contract, which allows the seven-day weekly range, and continue only with `nextCursor`. If the server returns `TRADING_JOURNAL_POLICY_RANGE_EXCEEDED` with `earliestAllowedAt`, the UI adds a five-second safety margin, clamps only `from`, and retries exactly once so a moving cutoff cannot invalidate the retry. The successful effective range remains in group state, so later cursor calls, refreshes, and retries after a network failure use the identical `from/to/cursor` filter. After a successful mutation every open panel atomically refreshes from its first cursor page, avoiding offset gaps, stale totals, and duplicates after hide, unhide, or important-filter changes. A selected date merges hidden-only keys even when no visible episode exists. Numeric pages also load the preceding page boundary: the earlier page owns a shared date/week group, and first, interior, and final pages each own their hidden-only groups exactly once. An empty unfiltered visible page instead exposes the total hidden count and a route into the dedicated recovery mode.

`GET /connection` supplies the authoritative `journalTier` and `limits`; the UI does not infer journal retention from search tier or admin role. Under the six-year backend policy, FREE retains three years, up to 50,000 fills and 100,000 financial events; PAID (including effective ADMIN) retains six years, up to 150,000 fills and 300,000 financial events. The UI renders the server-provided values and shows the archive quota guidance only for a six-year PAID policy. Changing tier alone does not instantly restore or prune historical data; out-of-range or over-limit data is pruned during the next sync. A `400 TRADING_JOURNAL_POLICY_RANGE_EXCEEDED` response includes `journalTier`, `historyYears`, `maxFills`, `maxLedgerEvents`, and `earliestAllowedAt`. The connection response does not supply current usage counts, so the UI displays server-provided limits only.

Calendar year browsing is independent of position, ledger, and wallet pages. Changing the year only reloads the calendar and preserves `historyDate`, `page`, `ledgerPage`, and `walletPage`. When a day filter is active, separate calendar state retains that date's server-provided boundaries, so browsing another year preserves the current list. Explicitly selecting or clearing a day still resets the position page to one.

## Monthly trading calendar

An initially collapsed section sits between the annual calendar and list tabs. Expanding it calls the existing `GET /episodes/calendar` with `outcome=PROFIT` and `outcome=LOSS`. Server-assigned outcomes count only closed positions, grouped by entry date as in the existing API. The two `episodeCount` values provide wins/losses, and their `netPnlByAsset` values are added only within the same asset for daily net P&L. Breakeven positions contribute zero net P&L; open positions are excluded. Different assets are never combined into one amount. Mixed positive/negative assets use a neutral cell background and individual amount colors.

Month navigation, This month, and month input preserve position pagination, the selected-date filter, the annual calendar year, and the summary period. Navigation within a year reuses fetched data; crossing years reloads both aggregates. Symbol, position, and important/hidden filters are shared, while outcome filters are fixed independently to show both wins and losses. Unregistered views are locked and make no requests. Errors expose a retry action without invented values, and out-of-policy dates are marked unavailable.

## Sync presentation

Disconnect is disabled during `QUEUED`, `RUNNING`, and `WAITING_RATE_LIMIT`, and the mutation callback blocks the API request. It also remains blocked while a connection has an `activeSyncId` whose status has not been restored, including restoration failures. Completion, failure, and monthly quota waiting allow disconnect again.

The landing capital-flow illustration contains four transfer circles (two inflows and two outflows), each with a persistent rectangular direction/amount callout above and beside it. Illustrative inflows total +7,640 USDT and outflows total −5,920 USDT, matching the metric cards. On mobile, the plot scrolls horizontally to keep the callouts readable.

The sync uses the range and archive windows selected by the server for the user's journal tier, including TRADE, INCOME, DEPOSIT, and WITHDRAWAL. While a sync is active, the frontend shows a single top progress strip with the server's completed/total window count and the current window kind/status, instead of rendering a card for every window. It notes that the active server-side sync continues after leaving the page. The strip disappears on completion. `REQUEST_UNCERTAIN` and `FAILED` remain visible as a compact issue count and the first public error code. It does not infer progress inside a window. The frontend consumes the server-provided:

- `QUEUED`, `RUNNING`, `WAITING_RATE_LIMIT`, `WAITING_QUOTA`, `PARTIALLY_COMPLETED`, `COMPLETED`, and `FAILED`
- fixed `from/to`
- `importedFills` and `importedLedgerEvents`
- determinate `completedWindows / totalWindows` progress
- each window's `kind`, `from/to`, `status`, `attemptCount`, and `errorCode`

`WAITING_RATE_LIMIT` is neither failure nor a monthly archive quota pause. Keep polling the same `syncId` every three seconds, show request-limit waiting with automatic resume pending, preserve progress, and hide new-sync/manual-resume actions. `retryAt` is a UTC ISO next server resume attempt, not an estimated completion time. Format valid timestamps in the browser time zone; omit null, missing, or invalid values. `BINANCE_RATE_LIMIT_WAIT`, `BINANCE_IP_BANNED`, `BINANCE_RATE_LIMIT_COORDINATOR_UNAVAILABLE`, and `TRADING_SYNC_WORKER_BUSY` do not appear as generic failure alerts in this state. Restore waiting jobs through `activeSyncId` after refresh.

Restore `activeSyncId` when present, otherwise `lastSyncId` for the latest user-requested result. Do not restore the legacy `resumableSyncId`. `PARTIALLY_COMPLETED` ends the current execution: show Partially completed, hide its progress strip, stop polling, and refresh connection, lists, summaries, and calendars. Apply the same refresh when the POST start response is already terminal.

Separate `historyBackfill={syncId,status,remainingWindows,retryAt}` quota waits show the remaining collection-window count and scheduled automatic resume in the user time zone. Omit absent or invalid times, and explain that this is a resume attempt rather than a completion estimate. Window counts are not trade counts or years. A monthly history wait does not block Sync now; this button always calls `POST /sync` and is never renamed Resume sync. Failed history exposes its own retry button calling `POST /sync/history`. History in `QUEUED/RUNNING/WAITING_RATE_LIMIT` is actually active: restore `activeSyncId`, block new syncs, and disable disconnection.

Transient network errors, timeouts, 429, and 502/503/504 during polling receive up to three spaced retries; other errors or exhausted retries show manual status refresh. The server automatically collects remaining older windows after the archive quota resets. Recent updates within 89 days avoid this archive quota but still use ordinary REST limits. Do not infer inner-window progress or exact completion times.

## DTO adapter and chart policy

Wire types match `TradingJournalResponses`, while the view adapter normalizes names:

- `commission → fee`, `fundingFee → funding`, `outcome → result`
- nullable detail `memo` values normalize to an empty editable string
- list `averageEntryPrice`, `averageExitPrice`, `fillCount`, and `entryNotional` values render on cards. Prices normally round at three decimal places, while values below `0.1` extend precision far enough to retain three significant decimal digits after leading zeroes.
- additive list/detail `important` and `hidden` values remain explicit UI state, with older fixture/response values defaulting safely to `false`
- detail prefers the backend's presentation-only `actions`. For older responses that do not yet include `actions`, the adapter alone preserves event order and aggregates only compatible consecutive runs.
- the legacy fallback never merges by time distance or globally by `orderId`. Different order IDs stay separate even in the same second; only consecutive events with one order ID and the same entry/exit family become one action. An opening order split across `INITIAL_ENTRY + SCALE_IN` remains `INITIAL_ENTRY`; the same order ID appearing again later starts a new run.
- an action uses the allocated-quantity-weighted fill price, final fill time, and original `fillCount`.
- `PROFIT`, `LOSS`, and `BREAKEVEN` render only as Profit, Loss, and Breakeven. Without an explicit liquidation field, the UI never infers liquidation.
- chart records become view arrays
- candle `openTimeEpochSeconds` remains epoch seconds
- marker `executedAtEpochMs` preserves milliseconds

The detail header places Profit/Loss beside the Binance market label. The action chart and summary appear before the position memo. Successful important/hidden updates do not show a separate success message; failures still show actionable feedback.

The detail view keeps one shared chart instance and switches it through an ordered Entry, Scale in N, Partial exit N, and Full exit navigator. The navigator sits directly below the chart as a line of points, with entry and final exit at its ends and intermediate actions between them. It supports arrow/Home/End keyboard movement and horizontal scrolling on mobile. `INITIAL_ENTRY` provides up to 240 context candles for `5m`, `1h`, `4h`, `1d`, and `1w`, followed by at most 120 continuation candles; `FINAL_EXIT` provides up to 240 candles for those timeframes. `SCALE_IN` and `PARTIAL_EXIT` provide up to 240 `5m` candles. The entry candle remains vivid and candles from `continuationStartIndex` are dimmed; the frontend also caps that segment at 120. `continuationStatus` is `NONE | FINAL_EXIT_INCLUDED | CAPPED_120 | OPEN_POSITION_120`. Older responses safely infer the first continuation index from the candle after the entry marker. When nullable `finalExitMarker` is inside the displayed range, a second coordinate-bound point is placed at its exact exit price. Older responses derive it only when the final-exit action and entry chart share the containing candle. No marker uses an above/below-bar arrow. A visible right price axis uses market-appropriate precision and an 84px minimum width. If no candle contains a fill time, the UI does not snap the point to a stale candle and shows a data-availability note. The legend retains the exact millisecond timestamp and price. This does not reconstruct the intrabar tick path. The selected-action summary shows time, quantity, weighted price, remaining position, allocated PnL/fee, order ID, and fill count; original fills remain collapsed by default.

The chart merges every episode landmark from the initial entry through the selected action when its containing candle is available. Only a chart marker and landmark belonging to the same action ID are deduplicated, so distinct actions remain visible even when type, millisecond, and price match. Markers that share one candle receive a small display-price offset so they remain distinct, while the legend preserves the exact execution price. Changing the detail route's episode ID discards the previous episode's memo, controls, and chart state before loading the next one. Intraday charts also draw a dashed vertical boundary at each 09:00 KST candle open.

## Financial semantics and ledger view

Summary `deposits/withdrawals` are signed USD-M Futures wallet transfers, not on-chain deposits or withdrawals. The UI labels them `Futures wallet inflow` and `Futures wallet outflow` to distinguish them from the separate actual deposits and withdrawals tab. The cumulative-change chart always displays a right Y-axis in USDT cumulative net-change amounts, not prices. The ledger tab uses numeric `/ledger` pages and displays `eventType`, `incomeType`, `asset`, `symbol`, `amount`, `occurredAt`, and `transactionId`. It never presents `FUTURES_WALLET_TRANSFER` as an on-chain transfer.

The second tab beneath the calendar uses `/summary/symbols` for retained closed episodes across all list dates and important/hidden modes. For each symbol and P&L asset it shows closed episode count, gross profit (sum of positive net results), gross loss (absolute sum of negative net results), and signed net P&L. An incomplete-financials count warns when non-settlement-asset fees may be omitted; different P&L assets are not summed together.

`financialsComplete` may be false, with non-settlement commissions retained in `commissionByAsset`. Hedge funding attribution is a deterministic absolute-exposure allocation, not an exchange-provided exact position-side attribution.

## Verification

```powershell
npm.cmd run test:trading-journal
npm.cmd run test:architecture
npm.cmd run lint
npm.cmd run build
```

API tests cover numeric important/visibility serialization, page/size-free hidden cursors with `nextCursor`, timezone hidden counts, partial flag PATCH responses, fixtures, and existing adapters. Period tests cover IANA-zone midnight and DST boundaries, list/detail/action time consistency, and duplicate-free first/interior/final numeric-page ownership for daily and weekly hidden groups. Flow tests cover a moving day/week retention cutoff with a one-time safety-margin retry, a failed next cursor retried with the saved range/cursor and accumulated items, preceding numeric-page boundary loading, seven-day weekly cursor expansion, post-mutation first-page synchronization for open panels, visible-zero/hidden-N date recovery, page correction, inactive-tab lazy loading, sync-status recovery, and detail-route changes. Chart tests also ensure distinct actions remain visible when their type, millisecond, and price match.
