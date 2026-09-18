# Chart Search SSE Frontend Lifecycle

## Purpose and Scope

This document describes the complete frontend lifecycle of chart-search SSE: when a connection is
created, how events update the UI, how failures and blue-green deployments recover, and when the
connection is explicitly closed.

- Backend payload and state contract: `PROGRESSIVE_CHART_SEARCH_CONTRACT.md`
- Implementation problems and refactoring record: `SSE_BLUE_GREEN_FRONTEND_REFACTORING.md`
- This document: current end-to-end connection lifecycle and operational rules

Related implementation:

- `src/modules/search/api/chartSearch.ts`: search-request polling API; uses `src/shared/api/request.ts` for timeout, cancellation and 401 handling
- `src/modules/search/api/chartSearchStream.ts`: fetch-based SSE connection/reconnect, HTTP failure classification, payload validation, snapshot/live state
- `src/modules/workspace/model/chartSearchMessageState.ts`: idempotent reconciliation and regression guards
- `src/modules/search/model/useChartSearchRealtime.ts`: React transport lifecycle, polling, and cleanup
- `src/modules/workspace/model/useWorkspaceSearchFlow.ts`: search-state reconciliation with workspace messages
- `src/modules/auth/model/useAuthFlow.ts`: lifecycle callbacks around the logout API
- `src/app/App.tsx`: orchestration between realtime search and authentication logout

## Lifecycle Overview

```text
Enter workspace and verify authentication
  -> select thread
  -> finish the thread's initial message load
  -> create a credentialed fetch SSE stream
  -> receive initial snapshot and apply current DB state
  -> receive live chart-search events
  -> update message contentJson and thread list
  -> on failure, reconnect after Retry-After and enable polling fallback
  -> receive reconnect snapshot and stop polling
  -> abort before thread change, page teardown, or logout
```

## 1. Connection Preconditions

SSE connects only when all of the following are true:

- current page is `workspace`
- `isAuthenticated=true`
- `selectedThreadId` exists
- initial messages for that thread are loaded and `messageListThreadId` matches
- the browser supports fetch response streams and `TextDecoder`

Loading messages first prepares the ASSISTANT messages addressed by SSE `assistantMessageId`. A
same-thread message refresh preserves the existing SSE connection.

Endpoint:

```text
GET {VITE_API_BASE_URL}/api/v1/chart-search/stream?threadId={threadId}
```

Creation:

```ts
fetch(url, {
  cache: 'no-store',
  credentials: 'include',
  headers: { Accept: 'text/event-stream' },
  signal,
})
```

Session authentication uses cookies. SSE is a read-only GET connection and does not carry the
`X-XSRF-TOKEN` mutation header. The fetch connection reads the initial HTTP status and JSON error
body, and sends the latest SSE `id` as `Last-Event-ID` when reconnecting. Local and production CORS
must allow credential cookies and `Last-Event-ID`.

## 2. Initial Snapshot

Immediately after initial connection and reconnect, the backend sends current database
state for the selected thread.

```text
event: snapshot
data: { threadId, serverTime, requests }
```

- Receives up to 50 latest requests.
- Identifies each request by `requestId`.
- Replaces each snapshot request completely instead of merging stale fields.
- Finds the ASSISTANT message by `assistantMessageId` and applies `assistantContentJson`.
- Marks the stream `healthy` and stops polling after a valid snapshot.

The reconnect snapshot is authoritative current database state and takes precedence over browser
memory.

## 3. Live chart-search Events

The backend publishes progress through:

```text
event: chart-search
data: {
  threadId,
  requestId,
  assistantMessageId,
  status,
  stage,
  assistantContentJson
}
```

Live events partially merge with the previous state for the same `requestId`. A representative
progression is:

```text
PENDING / REQUEST_ACCEPTED
  -> RUNNING / ANALYZING_IMAGE
  -> RUNNING / INPUT_PATTERN_READY
  -> RUNNING / SEARCHING
  -> SUCCEEDED / COMPLETED
```

When `inputPattern` becomes available, the input-pattern card can render before final results. On
`SUCCEEDED`, the same ASSISTANT message renders both `inputPattern` and `resultSet`.

## 4. Idempotency and Ordering

SSE, REST message loads, and polling responses can arrive out of order.

- An identical payload produces no transition.
- Delayed PENDING/RUNNING updates cannot regress a terminal state.
- Known in-progress stages cannot move backward.
- Unknown future stages are not assigned a guessed order.
- Snapshots are authoritative; regression guards apply to live/polling updates.
- Message and thread-list REST loads use latest-request-wins sequences.
- Only requests changed by SSE during a message load are overlaid onto its REST response.
- Exception: known `NEEDS_INPUT` + `IMAGE_REPLACEMENT_REQUIRED` states are reapplied even when unchanged during the load, preventing delayed REST responses from restoring rejected attachments or pending searches.

Terminal statuses:

```text
SUCCEEDED, FAILED, CANCELLED, NEEDS_INPUT
```

React updates and dependent REST reloads run only for real transitions.

Ordinary clarification is identified by `NEEDS_INPUT` + `SEARCH_NEEDS_INPUT` + the
`missing_chart_metadata` warning. Live SSE, polling, reconnect snapshots, and chat history render the
same structured `contentJson` path, mapping only standard `missingFields` to active-locale labels.
Legacy aliases are normalized at the input boundary; server-authored copy and unknown fields are not
exposed.

Image replacement ends loading and polling for that request even with `stage=ANALYZING_IMAGE`.
Remove IMAGE attachments and any open enlarged preview for the USER message identified by
`userMessageId`, and render localized Korean/English replacement guidance. Send a new image through
the existing upload flow while keeping the thread SSE connection. The server returns 404 for rejected
attachments and excludes them from history after refresh.

A request rejected because both search executor workers and the queue are full terminates as
`FAILED` + `SEARCH_CAPACITY_EXCEEDED`. Live `chart-search`, polling, and reconnect snapshots all pass
the code through the same message reconciliation and localized rendering path. The frontend does not
expose backend diagnostics, clear a draft prompt or newly selected image, automatically resubmit, or
retry immediately. Unrecognized codes continue to use the `UNKNOWN_SEARCH_ERROR` guidance.

## 5. Stream Health and Polling Fallback

| Status | Meaning | Polling |
| --- | --- | --- |
| `connecting` | waiting for initial/resumed snapshot | disabled |
| `healthy` | valid snapshot received | disabled |
| `degraded` | transport error or 10-second snapshot timeout | enabled |
| `unavailable` | fetch response streams unsupported | enabled |

When the stream is degraded/unavailable and a PENDING/RUNNING request is visible, the frontend polls
every three seconds:

```text
GET /api/v1/chart-search/requests/{requestId}
```

Polling is not a permanent replacement for SSE. The fetch stream reconnects after the server `retry`
value or the error response's `Retry-After`. A valid snapshot immediately clears both the polling
interval and the fallback notice.

Initial connection failures are classified by HTTP status and machine code.

| Response | UI guidance | Behavior |
| --- | --- | --- |
| `429 ACCOUNT_SSE_CONNECTION_LIMIT_EXCEEDED` | live-connection limit plus close-another-tab hint | switch to polling and reconnect after `Retry-After` |
| `503 SSE_CONNECTION_REGISTRY_UNAVAILABLE`, `SSE_CONNECTION_UNAVAILABLE` | temporary live-connection service failure | switch to polling and reconnect after `Retry-After` |
| network/payload failure or snapshot timeout | unstable live connection | switch to polling and reconnect at a bounded interval |

The client therefore does not guess whether the four-connection cap or a Redis registry failure
caused an opaque `onerror`.

## 6. Blue-Green Recovery

```text
Browser --SSE--> Blue
  -> Blue emits server-restarting or closes the connection
  -> frontend keeps the connection lifecycle active
  -> preserve the latest SSE id and wait to reconnect
  -> stream becomes degraded and active requests begin polling
  -> traffic switches to Green
  -> Browser --SSE--> Green reconnects with Last-Event-ID
  -> Green emits current DB snapshot
  -> frontend applies snapshot and becomes healthy
  -> polling stops
```

`server-restarting` and temporary read failures are not explicit cleanup conditions. The current
request may end, but the same lifecycle waits and reconnects while using the server event id to
transfer subscription ownership.

The backend must persist request and ASSISTANT-message state before SSE publication so another
instance can recover the same state through snapshot and polling.

## 7. Explicit Cleanup Conditions

| Situation | fetch SSE stream | Polling |
| --- | --- | --- |
| same-thread message refresh | preserved | follows current stream health |
| `server-restarting` or temporary read failure | wait and reconnect in the same lifecycle | enabled if needed |
| select another thread | abort old, create new | stop old interval |
| start new analysis or delete selected thread | abort | stop |
| leave workspace or unmount component | abort | stop |
| authentication loss or session expiration | abort during effect cleanup | stop |
| user logout | synchronously abort before API request | stop before API request |

Normal effect cleanup clears timeouts and calls `disconnect()`, which ultimately invokes
`AbortController.abort()`.

## 8. Logout Ordering

The backend deletes the HTTP session on logout but may not immediately close every already-open SSE
emitter for that user. The frontend therefore closes realtime work before sending the logout request.

```text
Click logout
  -> suspendRealtimeForLogout()
     -> abort fetch SSE
     -> clear polling interval
  -> POST /api/v1/auth/logout
  -> success: clear authUser
  -> failure: resumeRealtimeAfterLogoutFailure()
     -> reconnect selected-thread SSE
```

The `beforeRequest` callback executes synchronously before `logout()`. Therefore, even a slow backend
request starts only after the previous emitter has been closed. Network failure is an ordinary
operational error, so failure keeps the authenticated UI and recreates the realtime connection once.
The logout flow adds no separate retry loop or complex backoff; the recreated SSE lifecycle keeps its
normal bounded reconnect policy.

If the backend later closes every user emitter during logout, the frontend's proactive close remains
an idempotent cleanup operation.

## 9. Frontend and Backend Responsibilities

Frontend:

- create a fetch SSE stream with credential cookies
- reconcile snapshot/live/polling state and render it
- classify HTTP 429/503 and reconnect with `Retry-After`/`Last-Event-ID`
- close connections and intervals on lifecycle changes and before logout

Backend:

- authorize access to the requested thread
- persist state before publishing SSE
- provide initial/reconnect snapshots
- route reconnects to a ready instance after `server-restarting`
- preferably close all emitters for the user during logout

## 10. Verification

- `scripts/search/chart-search-sse.test.ts`: credential URL, snapshots/live events, validation, reconnect
- `scripts/workspace/workspace-search-flow.test.tsx`: thread changes, polling, timeout, identical live/snapshot/polling capacity-failure handling, logout suspend/resume
- `scripts/auth/auth-logout-flow.test.tsx`: close-before-logout ordering and failure recovery
- Deployment E2E: start a search on Blue, switch traffic to Green, verify snapshot recovery
