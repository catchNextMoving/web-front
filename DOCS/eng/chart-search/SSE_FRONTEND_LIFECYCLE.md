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
- `src/modules/search/api/chartSearchStream.ts`: EventSource creation, payload validation, snapshot/live state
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
  -> create credentialed EventSource
  -> receive initial snapshot and apply current DB state
  -> receive live chart-search events
  -> update message contentJson and thread list
  -> on failure, keep EventSource reconnecting and enable polling fallback
  -> receive reconnect snapshot and stop polling
  -> close before thread change, page teardown, or logout
```

## 1. Connection Preconditions

SSE connects only when all of the following are true:

- current page is `workspace`
- `isAuthenticated=true`
- `selectedThreadId` exists
- initial messages for that thread are loaded and `messageListThreadId` matches
- the browser supports `EventSource`

Loading messages first prepares the ASSISTANT messages addressed by SSE `assistantMessageId`. A
same-thread message refresh preserves the existing SSE connection.

Endpoint:

```text
GET {VITE_API_BASE_URL}/api/v1/chart-search/stream?threadId={threadId}
```

Creation:

```ts
new EventSource(url, { withCredentials: true })
```

Session authentication uses cookies. SSE is a read-only GET connection and does not carry the
`X-XSRF-TOKEN` mutation header. Browser EventSource cannot set arbitrary custom headers, so
credential cookies and CORS must be configured correctly in both local and production environments.

## 2. Initial Snapshot

Immediately after initial connection and automatic reconnect, the backend sends current database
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

Image replacement ends loading and polling for that request even with `stage=ANALYZING_IMAGE`.
Remove IMAGE attachments and any open enlarged preview for the USER message identified by
`userMessageId`, and render localized Korean/English replacement guidance. Send a new image through
the existing upload flow while keeping the thread SSE connection. The server returns 404 for rejected
attachments and excludes them from history after refresh.

## 5. Stream Health and Polling Fallback

| Status | Meaning | Polling |
| --- | --- | --- |
| `connecting` | waiting for initial/resumed snapshot | disabled |
| `healthy` | valid snapshot received | disabled |
| `degraded` | transport error or 10-second snapshot timeout | enabled |
| `unavailable` | EventSource unsupported | enabled |

When the stream is degraded/unavailable and a PENDING/RUNNING request is visible, the frontend polls
every three seconds:

```text
GET /api/v1/chart-search/requests/{requestId}
```

Polling is not a permanent replacement for SSE. EventSource automatic reconnect remains active, and
the polling interval is cleared immediately after a valid snapshot.

## 6. Blue-Green Recovery

```text
Browser --SSE--> Blue
  -> Blue emits server-restarting or closes the connection
  -> frontend does not call source.close()
  -> EventSource automatic reconnect remains enabled
  -> stream becomes degraded and active requests begin polling
  -> traffic switches to Green
  -> Browser --SSE--> Green automatically reconnects
  -> Green emits current DB snapshot
  -> frontend applies snapshot and becomes healthy
  -> polling stops
```

`server-restarting` and temporary `onerror` events are not explicit cleanup conditions. Calling
`close()` there would permanently stop browser automatic reconnect.

The backend must persist request and ASSISTANT-message state before SSE publication so another
instance can recover the same state through snapshot and polling.

## 7. Explicit Cleanup Conditions

| Situation | EventSource | Polling |
| --- | --- | --- |
| same-thread message refresh | preserved | follows current stream health |
| `server-restarting` or temporary `onerror` | preserved and reconnecting | enabled if needed |
| select another thread | close old, create new | stop old interval |
| start new analysis or delete selected thread | close | stop |
| leave workspace or unmount component | close | stop |
| authentication loss or session expiration | close during effect cleanup | stop |
| user logout | synchronously close before API request | stop before API request |

Normal effect cleanup clears timeouts and calls `disconnect()`, which ultimately invokes
`EventSource.close()`.

## 8. Logout Ordering

The backend deletes the HTTP session on logout but may not immediately close every already-open SSE
emitter for that user. The frontend therefore closes realtime work before sending the logout request.

```text
Click logout
  -> suspendRealtimeForLogout()
     -> EventSource.close()
     -> clear polling interval
  -> POST /api/v1/auth/logout
  -> success: clear authUser
  -> failure: resumeRealtimeAfterLogoutFailure()
     -> reconnect selected-thread SSE
```

The `beforeRequest` callback executes synchronously before `logout()`. Therefore, even a slow backend
request starts only after the previous emitter has been closed. Network failure is an ordinary
operational error, so failure keeps the authenticated UI and recreates the realtime connection once.
No additional retry loop or complex backoff is introduced.

If the backend later closes every user emitter during logout, the frontend's proactive close remains
an idempotent cleanup operation.

## 9. Frontend and Backend Responsibilities

Frontend:

- create EventSource with credential cookies
- reconcile snapshot/live/polling state and render it
- preserve browser reconnect on temporary failures
- close connections and intervals on lifecycle changes and before logout

Backend:

- authorize access to the requested thread
- persist state before publishing SSE
- provide initial/reconnect snapshots
- route reconnects to a ready instance after `server-restarting`
- preferably close all emitters for the user during logout

## 10. Verification

- `scripts/search/chart-search-sse.test.ts`: credential URL, snapshots/live events, validation, reconnect
- `scripts/workspace/workspace-search-flow.test.tsx`: thread changes, polling, timeout, logout suspend/resume
- `scripts/auth/auth-logout-flow.test.tsx`: close-before-logout ordering and failure recovery
- Deployment E2E: start a search on Blue, switch traffic to Green, verify snapshot recovery
