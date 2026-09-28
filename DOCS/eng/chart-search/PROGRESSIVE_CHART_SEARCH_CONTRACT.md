# PROGRESSIVE_CHART_SEARCH_CONTRACT

This document describes the recommended contract for progressively rendering chart image search work across the frontend, the main server, and the search/analysis server.

This is a baseline proposal, not an unquestionable rule. Main-server and search-engine implementers should review it critically against failure recovery, persistence, queue design, operating cost, and scalability. If there is a structurally better direction, they should propose it. The external frontend contract should still remain as simple as possible.

## Goals

- The frontend sends one search request.
- The extracted input pattern can appear before the final result set is ready.
- Final similar-window results are added to the same assistant message.
- SSE disconnects and page refreshes can recover through polling.
- Field names stay market-neutral enough for crypto, stocks, ETFs, indices, forex, and future asset classes.

## Recommended Ownership

### Frontend

- Sends image and prompt once through `POST /api/v1/chat/threads` or `POST /api/v1/chat/threads/{threadId}/messages`.
- Subscribes to `GET /api/v1/chart-search/stream?threadId={threadId}` with SSE.
- Replaces the matching assistant message `contentJson` by `assistantMessageId`.
- Shows the input-pattern card during `RUNNING` when `inputPattern` exists.
- Shows both `inputPattern` and `resultSet` when status is `SUCCEEDED`.
- Uses `GET /api/v1/chart-search/requests/{requestId}` polling fallback when SSE fails.

#### ADMIN search engine version selection

- Shows the search engine version control only when `/api/v1/auth/me` returns the `admin` role. Role comparison may be case-insensitive, but regular users never receive the control.
- Before an ADMIN search, calls `GET /api/v1/chart-search/engine-versions`. The response provides `defaultVersion` and `versions: [{ version, displayName, selectable }]`; the frontend renders the server catalog without hard-coded engine ids.
- Selects the server-declared default first. If that version is not selectable, it uses the first selectable version. When no version is selectable or loading fails, submission stays blocked and the UI offers a reload action.
- Renders any entry with `selectable=false` as a disabled option with localized Korean and English guidance.
- Includes `contentJson.searchPreferences.searchEngineVersion` only for ADMIN requests. Regular-user requests omit the field entirely, including any default value.
- Maps `CHAT_SEARCH_ENGINE_VERSION_FORBIDDEN` and `CHAT_SEARCH_ENGINE_VERSION_UNAVAILABLE` from stable codes to localized copy instead of exposing backend-authored text. It does not resubmit automatically and preserves the current prompt and attached image.

### Main Server

- Owns auth, token/billing policy, chat persistence, search request state, and SSE publication.
- Stores the USER message and ASSISTANT RUNNING message before returning quickly.
- Orchestrates calls to the search/analysis server or publishes queue jobs.
- Persists `inputPattern` before publishing the intermediate SSE snapshot.
- Persists `resultSet` before publishing the final SSE snapshot.
- Keeps the polling endpoint aligned with the exact same `assistantContentJson` snapshot.

### Search / Analysis Server

- Owns image analysis, input pattern extraction, and similar-window search computation.
- Does not own user auth, token charging, chat message persistence, or direct frontend SSE.
- Returns market-neutral fields such as `assetClass`, `market`, `symbol`, `exchange`, `timeframe`, `dataProvider`, and `instrumentType`.

## Recommended Flow

```text
Frontend
  -> Main Server: upload image + request

Main Server
  -> DB: save USER message
  -> DB: save ASSISTANT RUNNING message
  -> DB: save chartSearchRequest RUNNING
  -> Frontend: quick response

Frontend
  -> Main Server: subscribe to thread SSE

Main Server
  -> Search/Analysis Server: request image analysis

Search/Analysis Server
  -> Main Server: return inputPattern

Main Server
  -> DB: save inputPattern
  -> SSE: RUNNING + stage=INPUT_PATTERN_READY + inputPattern

Main Server
  -> Search/Analysis Server: request similar-window search

Search/Analysis Server
  -> Main Server: return resultSet

Main Server
  -> DB: save resultSet
  -> SSE: SUCCEEDED + stage=COMPLETED + inputPattern + resultSet
```

For short-running early implementations, the main server may call the search/analysis server sequentially over HTTP. When jobs become slower or concurrency grows, prefer a queue/worker model.

## Queue Or Callback Mode

For long-running asynchronous work, choose one of these patterns:

- Recommended queue: events such as `chart_search_requested`, `input_pattern_ready`, `chart_search_completed`, and `chart_search_failed`.
- Internal callback: the search/analysis server calls internal main-server endpoints with stage results.

Either way, do not change the frontend contract. The frontend should still know only about one upload request and the thread SSE stream.

## SSE Event Principle

SSE payloads should be full current-state snapshots, not deltas. If an event is missed, the next event or polling response should be enough to restore the UI.

Both production and cross-origin local connections require the session cookie, so create the fetch
SSE connection with `credentials: 'include'`. The initial event order is `connected`, then `snapshot`.
The snapshot contains up to 50 latest database states for the selected thread. Replace each request
completely by `requestId` for snapshots, and merge only live events with the previous request state.
Then update assistant messages by `assistantMessageId`.

Do not terminate the connection lifecycle on deployment `server-restarting` events or temporary read
failures. Reconnect after the server `retry` value or HTTP `Retry-After`, send the latest event id as
`Last-Event-ID`, and apply the reconnect snapshot as durable database state. Read initial JSON errors
so `429 ACCOUNT_SSE_CONNECTION_LIMIT_EXCEEDED` and Redis-related `503` responses produce distinct
guidance. Use polling fallback for PENDING/RUNNING requests while the stream is unavailable, and disable the
fallback after a valid snapshot arrives. Close explicitly only on component unmount, thread change,
or immediately before the backend logout request.

When search admission returns `429 ACCOUNT_SEARCH_RATE_LIMIT_EXCEEDED` with
`details.retryAfterSeconds`, the frontend preserves the prompt and image. It displays the remaining
seconds, blocks both the button and submit handler until expiry, and never automatically resubmits the
search.

Event name:

```text
chart-search
```

Common wrapper:

```json
{
  "threadId": 10,
  "assistantMessageId": 55,
  "requestId": 123,
  "status": "RUNNING",
  "assistantContentJson": {}
}
```

`assistantContentJson` should be directly persistable/renderable as the assistant message `contentJson`.

## Status And Stage

`status` is the coarse state. `stage` describes progress.

- `PENDING`: accepted and waiting to start
- `RUNNING`: work in progress
- `NEEDS_INPUT`: user input needs clarification
- `NOT_FOUND`: no results
- `FAILED`: work failed
- `CANCELLED`: work cancelled
- `SUCCEEDED`: work completed

Recommended `stage` values:

- `REQUEST_ACCEPTED`
- `ANALYZING_IMAGE`
- `INPUT_PATTERN_READY`
- `SEARCHING`
- `COMPLETED`
- `FAILED`

The frontend should ignore unknown `stage` values and render from `status` plus available data such as `inputPattern` and `resultSet`.

## RUNNING: Request Accepted

```json
{
  "status": "RUNNING",
  "stage": "ANALYZING_IMAGE",
  "requestId": 123,
  "message": "Analyzing the chart pattern from the image."
}
```

Frontend display:

- Loading state in the assistant response.

## RUNNING: Input Pattern Ready

```json
{
  "status": "RUNNING",
  "stage": "INPUT_PATTERN_READY",
  "requestId": 123,
  "message": "Input pattern is ready. Searching similar chart windows.",
  "inputPattern": {
    "assetClass": "crypto",
    "market": "BINANCE_USDT_FUTURES",
    "symbol": "BTCUSDT",
    "exchange": "BINANCE",
    "timeframe": "1w",
    "instrumentType": "perpetual",
    "dataProvider": "binance",
    "pointCount": 64,
    "extractionConfidence": 0.92,
    "extractionMethod": "database_with_image_tail",
    "points": [
      { "x": 0, "y": 0.22 },
      { "x": 1, "y": 0.2 },
      { "x": 2, "y": 0.28 }
    ]
  }
}
```

Frontend display:

- Input-pattern card
- Extraction method in the card title area
- Searching state for similar windows
- Do not display internal normalization mode.

`inputPattern.extractionMethod` is the frontend-facing field that describes how the input pattern used for search was produced.

| Value | Frontend label |
| --- | --- |
| `database` | Based on original DB data |
| `database_with_image_tail` | DB data + image enhancement |
| `image_fallback` | Based on image recognition |

- The frontend does not call the search-engine API directly. It reads `contentJson.inputPattern.extractionMethod` from assistant messages and the same path under `assistantContentJson` in SSE and search-status responses.
- Older persisted results may omit the field or provide `null`; in that case, the extraction-method badge is hidden.
- If `inputPattern` itself is absent for `NEEDS_INPUT`, extraction failure, or similar states, the input-pattern card is not rendered.
- Internal `searchContext.querySource` is not a frontend display source.

## SUCCEEDED: Search Completed

```json
{
  "status": "SUCCEEDED",
  "stage": "COMPLETED",
  "requestId": 123,
  "inputPattern": {
    "assetClass": "crypto",
    "symbol": "BTCUSDT",
    "timeframe": "1w",
    "instrumentType": "perpetual",
    "pointCount": 64,
    "extractionConfidence": 0.92,
    "extractionMethod": "database_with_image_tail",
    "points": [0.22, 0.2, 0.28]
  },
  "resultSet": {
    "status": "succeeded",
    "resultCount": 20,
    "chartPreviewLimit": 4,
    "results": []
  }
}
```

Frontend display:

- Input-pattern card
- Similar-window result cards

## resultSet Contract

Each result must include enough `chartTarget` data to navigate to `/charts`.

```json
{
  "rank": 1,
  "similarityScore": 0.38,
  "market": {
    "listingId": "binance:usdt_futures:BTCUSDT",
    "symbol": "BTCUSDT",
    "displayName": "BTCUSDT",
    "timeframe": "1w"
  },
  "chartTarget": {
    "listingId": "binance:usdt_futures:BTCUSDT",
    "timeframe": "1w",
    "startTime": 1711929600,
    "endTime": 1715731200,
    "highlightStartTime": 1713139200,
    "highlightEndTime": 1715731200
  },
  "window": {
    "startTime": 1711929600,
    "endTime": 1715731200
  }
}
```

## Persistence And Recovery

The main server should persist at least:

- `chartSearchRequest.id`
- `threadId`
- `assistantMessageId`
- `status`
- `stage`
- `inputPattern`
- `resultSet`
- `errorCode`
- `createdAt`, `updatedAt`, `completedAt`

Persist before publishing SSE. Then message loading and polling can restore the same state after SSE loss or page refresh.

## Idempotency And Ordering

- Stage updates for the same `requestId` should be idempotent.
- A late lower-stage event must not overwrite a higher-stage state.
- After `SUCCEEDED`, `FAILED`, `CANCELLED`, or `NEEDS_INPUT`, treat the request as terminal and ignore delayed PENDING/RUNNING updates.
- Callback and queue consumers should assume duplicate messages are possible.

## Additional Input Requests

Ordinary metadata clarification uses the following structure across every transport and persistence path.

```json
{
  "status": "NEEDS_INPUT",
  "message": null,
  "errorCode": "SEARCH_NEEDS_INPUT",
  "warnings": [{ "code": "missing_chart_metadata" }],
  "missingFields": ["symbol", "timeframe"],
  "inputPattern": {},
  "resultSet": null
}
```

- Allowed `missingFields` values are `symbol`, `timeframe`, `asset_class`, `instrument_type`, `product_form`, and `image`. The frontend maps them to localized labels for symbol, timeframe, asset class, instrument type, cash/derivative form, and chart image.
- SSE `assistantContentJson`, polling/reconnect snapshot `assistantContentJson`, and chat-history `contentJson` use the same structure and converge on one rendering path.
- Never use `message`, `errorMessage`, or `warnings[].message` as user-facing copy. Historical responses with English server copy but no `missingFields` still render general guidance in the active locale.
- For mixed deployments and historical data, the frontend input boundary normalizes `interval -> timeframe`, `assetClass -> asset_class`, `instrumentType -> instrument_type`, `productForm -> product_form`, and `date_range`/`dateRange -> image`.
- Unknown fields are not exposed. Omit their list and fall back to general clarification guidance. Do not parse user-facing text to infer state or fields.

## Chart Image Replacement

- Check `status=NEEDS_INPUT`, `errorCode=IMAGE_REPLACEMENT_REQUIRED`, and `warnings=[{"code":"image_replacement_required"}]` in SSE/status `assistantContentJson` and history `contentJson`. `message` is null, `missingFields=["image"]`, and `inputPattern` and `resultSet` are null.
- The request is terminal even with `stage=ANALYZING_IMAGE`. Stop loading and request polling without automatically retrying the same image. Keep the thread SSE connection available for subsequent searches.
- Render the i18n copy `차트정보를 인식할 수 없습니다. 다른 이미지를 첨부해 주세요.` in Korean and `We couldn't recognize chart information. Please attach another image.` in English. Do not expose server-authored copy or raw `missingFields`.
- Use `userMessageId` from live updates, polling, and reconnect snapshots to remove IMAGE attachments from that USER message and close any open enlarged preview. The existing successful submission flow releases the local upload preview. Preserve other messages' images and any newly selected image.
- The server deletes the files, returns 404 for attachment retrieval, and excludes them from history `attachments` after refresh. Reapply known rejection states to delayed history responses so they cannot restore the image or restart the pending state.
- Send a new image through the existing message upload flow to start a new search. Preserve the existing presentation and attachment retention for ordinary `SEARCH_NEEDS_INPUT` and `FAILED` responses.

## Failure Handling

Search can fail after the input pattern is ready. In that case, include `inputPattern` in the `FAILED` `assistantContentJson` when possible.

```json
{
  "status": "FAILED",
  "stage": "FAILED",
  "requestId": 123,
  "inputPattern": {},
  "errorCode": "SEARCH_ENGINE_TIMEOUT",
  "message": null
}
```

Supported `FAILED` error codes are:

- `SEARCH_CAPACITY_EXCEEDED`
- `SEARCH_ENGINE_UNAVAILABLE`
- `SEARCH_ENGINE_TIMEOUT`
- `IMAGE_ANALYSIS_FAILED`
- `PATTERN_EXTRACTION_FAILED`
- `INVALID_REQUEST`
- `UNKNOWN_SEARCH_ERROR`

`assistantContentJson` does not include `errorMessage`. The frontend keeps the input-pattern card
and maps `errorCode` to copy in the active locale. Missing or unrecognized codes use the
`UNKNOWN_SEARCH_ERROR` copy, and backend `message` is not rendered as the failure description.

`SEARCH_CAPACITY_EXCEEDED` means both the search executor workers and queue were full. Because the
request has already been created and then terminates as `FAILED`, show "Search traffic is currently
high. Please try again shortly." whether `assistantContentJson.errorCode` arrives through a live SSE
`chart-search` event, polling, or a reconnect snapshot. Do not expose backend diagnostic
`message`/`errorMessage`, clear a draft prompt or newly selected image, automatically resubmit the
search, or retry it immediately.

## Field Naming Policy

Recommended fields:

- `inputPattern`
- `assetClass`
- `market`
- `symbol`
- `exchange`
- `timeframe`
- `instrumentType`
- `dataProvider`
- `pointCount`
- `extractionConfidence`
- `extractionMethod`
- `points`
- `resultSet`

For transition compatibility, the frontend can read some aliases such as `extractedPattern`, `patternSummary`, `queryPattern`, `confidence`, `imageConfidence`, `values`, and `series`. New server work should prefer the recommended fields.

## Current Frontend Status

- Renders `inputPattern` during `RUNNING` when available.
- Keeps `inputPattern` visible for `FAILED` and `NOT_FOUND` when available.
- Maps `FAILED` `assistantContentJson.errorCode` values to Korean/English i18n copy without exposing backend-authored messages.
- Shows the same `SEARCH_CAPACITY_EXCEEDED` traffic guidance for live SSE, polling, and reconnect snapshots without automatic resubmission.
- Renders `inputPattern` and `resultSet` together for `SUCCEEDED`.
- Shows an extraction-method badge in the input-pattern card title when `inputPattern.extractionMethod` is recognized.
- Omits the badge when `extractionMethod` is missing, `null`, or unknown.
- Keeps the existing polling fallback when SSE fails.
