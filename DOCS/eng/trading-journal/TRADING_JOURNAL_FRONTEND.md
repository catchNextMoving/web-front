# Binance USDⓈ-M Trading Journal Frontend

## Status

- Frontend implementation: complete for the currently confirmed contract
- Backend source of truth: controller/response DTOs and `DOCS/eng/trading-journal/frontend-api.md` in `C:/Users/user/.codex/worktrees/615e/weasel`
- Search/analysis dependency: none
- Charts: existing `lightweight-charts`; no new dependency

Use `VITE_TRADING_JOURNAL_FIXTURES=true` only to exercise the flow without the backend. Never enable it in production.

## Routes and ownership

- `/trading-journal`: connection/sync, period summary, server-filtered position pages, and ledger-event pages
- `/trading-journal/:episodeId`: memo, fill events, and event charts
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

Date filters remain `YYYY-MM-DD` in the URL and become UTC epoch milliseconds at the request boundary. `to` is exclusive. Position `symbol`, `positionSide(BOTH|LONG|SHORT)`, and `outcome(PROFIT|LOSS|BREAKEVEN)`, plus ledger `eventType(FUNDING_FEE|FUTURES_WALLET_TRANSFER|OTHER)`, are URL state.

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
- details compute weighted entry/exit averages from allocated quantity and fill price
- chart records become view arrays
- candle `openTimeEpochSeconds` remains epoch seconds
- marker `executedAtEpochMs` preserves milliseconds

`INITIAL_ENTRY` and `FINAL_EXIT` provide up to 120 candles for `5m`, `1h`, `4h`, `1d`, and `1w`. `SCALE_IN` and `PARTIAL_EXIT` provide up to 120 `5m` candles. The UI renders only returned candles, never adds future candles, and shows the exact marker timestamp and price separately. This does not reconstruct the intrabar tick path.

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

API tests cover position filter-hash inputs, independent ledger cursor/filter queries, nullable memo normalization, adapter behavior, exact marker timestamps, and the `PATCH /memo` 204 response. Flow tests cover both URL cursor flows, active-sync restoration and window states, detail timeframes, empty memos, and the 4,000-character memo flow.
