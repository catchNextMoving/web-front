# Binance USDⓈ-M Trading Journal Frontend

## Status

- Frontend implementation: complete for the currently confirmed contract
- Backend source of truth: controller/response DTOs and `DOCS/eng/trading-journal/frontend-api.md` in `C:/Users/user/.codex/worktrees/615e/weasel`
- Search/analysis dependency: none
- Charts: existing `lightweight-charts`; no new dependency

Use `VITE_TRADING_JOURNAL_FIXTURES=true` only to exercise the flow without the backend. Never enable it in production.

## Routes and ownership

- `/trading-journal`: connection/sync, period summary, server-filtered position pages, and ledger-event pages
- `/trading-journal/:episodeId`: memo, order-based action navigator, and one shared selected-action chart
- `src/modules/trading-journal/api`: confirmed wire DTOs, adapter, HTTP/fixture clients
- `src/modules/trading-journal/model`: async reads, sync polling, and mutations
- `src/modules/trading-journal/components`: candle/cumulative charts and responsive styles
- `src/modules/trading-journal/pages`: route composition and URL state

## Confirmed API

All endpoints are under `/api/v1/trading-journal` and use the authenticated session and SPA CSRF contract.

| Method | Path | Frontend behavior |
| --- | --- | --- |
| `POST` | `/connection` | Connect API credentials, then start the initial sync |
| `GET` | `/connection` | Show fingerprint/state/last sync and restore `activeSyncId` |
| `DELETE` | `/connection` | Destroy credentials while retaining imported data and memos |
| `POST` | `/sync` | Start a sync and receive `202` |
| `GET` | `/sync/{syncId}` | Poll every three seconds while queued/running and show six window states |
| `GET` | `/episodes?from={epochMs}&to={epochMs}&limit=10&cursor={opaque}&symbol=&positionSide=&outcome=` | Filter-hashed keyset page |
| `GET` | `/episodes/{id}` | Events and timeframe charts |
| `PATCH` | `/episodes/{id}/memo` | `{"memo":"..."}`, up to 4,000 characters, success `204` |
| `GET` | `/summary?from={epochMs}&to={epochMs}` | Period totals and daily cumulative series |
| `GET` | `/ledger?from={epochMs}&to={epochMs}&eventType=&limit=10&cursor={opaque}` | Individual ledger-event keyset page |

The shared period defaults to one month and offers 1/3/6-month and 1/3-year presets plus a custom range. `from`, `to`, and `range` remain URL state, and a range cannot exceed three years. The UI presents the end date as inclusive; the request boundary converts the start date to UTC midnight and the end date to the following UTC midnight as an exclusive epoch-millisecond boundary. The same range controls the summary, positions, and ledger events. Positions use entry date, ledger events use occurrence date, and the summary uses fills and fund movements within the period. Position `symbol`, `positionSide(BOTH|LONG|SHORT)`, and `outcome(PROFIT|LOSS|BREAKEVEN)`, plus ledger `eventType(FUNDING_FEE|FUTURES_WALLET_TRANSFER|OTHER)`, are also URL state.

Positions use `cursor/trail`, while ledger events use independent `ledgerCursor/ledgerTrail` state. Filter combinations participate in the server cursor hash, so applying a period or filter clears the corresponding cursor state. A shared period change resets both lists.

## Sync presentation

The initial sync divides up to three years into three annual ranges and processes TRADE and INCOME archives separately: six windows. The frontend renders the server-provided:

- `QUEUED`, `RUNNING`, `COMPLETED`, and `FAILED`
- fixed `from/to`
- `importedFills` and `importedLedgerEvents`
- determinate `completedWindows / totalWindows` progress
- each window's `kind`, `from/to`, `status`, `attemptCount`, and `errorCode`

When `GET /connection` returns `activeSyncId`, the frontend immediately fetches that job and resumes polling after refresh. `REQUEST_UNCERTAIN` and `FAILED` windows are emphasized with their public error code.

## DTO adapter and chart policy

Wire types match `TradingJournalResponses`, while the view adapter normalizes names:

- `commission → fee`, `fundingFee → funding`, `outcome → result`
- nullable detail `memo` values normalize to an empty editable string
- list `averageEntryPrice`, `averageExitPrice`, and `fillCount` values render directly on cards
- detail prefers the backend's presentation-only `actions`. For older responses that do not yet include `actions`, the adapter alone aggregates legacy `events` by `orderId`.
- the legacy fallback never merges by time distance. Different order IDs stay separate even in the same second; only consecutive split fills from one order become one action.
- an action uses the allocated-quantity-weighted fill price, final fill time, and original `fillCount`.
- `PROFIT`, `LOSS`, and `BREAKEVEN` render only as Profit, Loss, and Breakeven. Without an explicit liquidation field, the UI never infers liquidation.
- chart records become view arrays
- candle `openTimeEpochSeconds` remains epoch seconds
- marker `executedAtEpochMs` preserves milliseconds

The detail view keeps one shared chart instance and switches it through an ordered Entry, Scale in N, Partial exit N, and Full exit navigator. It supports arrow/Home/End keyboard movement and horizontal scrolling on mobile. `INITIAL_ENTRY` and `FINAL_EXIT` provide up to 240 candles for `5m`, `1h`, `4h`, `1d`, and `1w`. `SCALE_IN` and `PARTIAL_EXIT` provide up to 240 `5m` candles. The UI renders every returned candle and never appends future candles. A visible right price axis uses market-appropriate precision and an 84px minimum width. Instead of above/below-bar arrows, two coordinate-bound point series place a small dot at `marker.price` on the candle containing the exact fill timestamp. The inner color distinguishes BUY/SELL and the ring distinguishes initial entry, scale-in, partial exit, and final exit. If no candle contains the fill time, the UI does not snap the point to a stale candle and shows a data-availability note. The legend retains the exact millisecond timestamp and price. This does not reconstruct the intrabar tick path. The selected-action summary shows time, quantity, weighted price, remaining position, allocated PnL/fee, order ID, and fill count; original fills remain collapsed by default.

## Financial semantics and ledger view

Summary `deposits/withdrawals` are signed USD-M Futures wallet transfers, not on-chain deposits or withdrawals. The ledger tab pages individual `/ledger` events and displays `eventType`, `incomeType`, `asset`, `symbol`, `amount`, `occurredAt`, and `transactionId`. It never presents `FUTURES_WALLET_TRANSFER` as an on-chain transfer.

`financialsComplete` may be false, with non-settlement commissions retained in `commissionByAsset`. Hedge funding attribution is a deterministic absolute-exposure allocation, not an exchange-provided exact position-side attribution.

## Verification

```powershell
npm.cmd run test:trading-journal
npm.cmd run test:architecture
npm.cmd run lint
npm.cmd run build
```

API tests cover position filter-hash inputs, independent ledger cursor/filter queries, nullable memo normalization, presentation-action priority, order-ID fallback aggregation, exact marker timestamps, and the `PATCH /memo` 204 response. Period tests cover browser-local calendar dates, exclusive UTC end boundaries, leap days, the three-year limit, and URL restoration. Chart renderer tests cover all 240 returned candles, the right axis, price-coordinate point series, data updates on one instance, and missing-candle safety. Flow tests cover the shared range across all three reads, both URL cursor flows, active-sync restoration, single-chart action selection, one split final action, distinct partial exits, non-liquidation profit/loss labels, empty memos, and the 4,000-character memo flow.
