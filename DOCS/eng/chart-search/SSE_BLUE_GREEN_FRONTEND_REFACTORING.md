# Chart Search SSE Blue-Green Frontend Refactoring Record

## Purpose

This document records the problems found while adapting chart-search SSE to blue-green deployment
and the results of multiple frontend review/refactoring passes. The normative API contract remains in
`PROGRESSIVE_CHART_SEARCH_CONTRACT.md`; this document focuses on failure modes, implementation
decisions, maintainability improvements, and verification evidence.

No backend contract conflict required renegotiation. The missing work was in the frontend: treating
reconnect snapshots as authoritative, resolving ordering races between SSE and REST, and separating
stream health from polling eligibility.

## Initial Implementation

The earlier client handled only the `chart-search` event. It could enable polling after an error but
did not apply the reconnect `snapshot`. Parsing, state reconciliation, message mutation, and side
effects were also mixed in one React hook.

The implementation was improved as follows:

- Extracted the SSE client into `src/modules/search/api/chartSearchStream.ts`.
- Created `EventSource` with `withCredentials: true` for session cookies.
- Reconciled initial/reconnect `snapshot` and live `chart-search` events idempotently by `requestId`.
- Kept EventSource open on `server-restarting` and `onerror` so browser reconnect remained active.
- Closed the stream only on component unmount or thread change.
- Used polling while no valid snapshot was available or the stream was degraded, then disabled it
  after a valid snapshot.

This allows a browser connected to the draining instance to reconnect to the ready instance and
restore the latest durable database state.

## First Review Refactoring

### A late message response could overwrite newer SSE state

A message request could start, receive a terminal SSE update while in flight, then finish with older
message data and roll the UI back. Responses from rapid thread changes could also arrive out of
order.

Solution:

- Assigned an increasing sequence to message loads and accepted only the latest response.
- Compared search state at request start with state at response time.
- Reapplied SSE state only for request IDs that changed while the REST request was in flight.
- Preserved newer REST data for unrelated request IDs instead of blindly overlaying every SSE state.

Maintenance improvement:

- Thread changes and repeated reloads no longer allow stale responses to contaminate the active UI.
- Conflict resolution is request-specific rather than declaring either REST or SSE globally newer.

### Duplicate terminal events could repeat side effects

Reconnect and at-least-once delivery can replay an already applied terminal state. The old behavior
could cause unnecessary rendering and repeated message/thread reloads.

Solution:

- Used deep equality and produced transitions only for real state changes.
- Triggered message/thread reloads only from meaningful transitions.
- Extracted pure reconciliation logic into
  `src/modules/workspace/model/chartSearchMessageState.ts`.

Maintenance improvement:

- Duplicate delivery is explicitly idempotent.
- State merging and side-effect decisions can be unit-tested without React.

## Second Review Refactoring

### Delayed events could regress a terminal state or stage

Traffic switching, network delay, or an older polling response can arrive after completion. A plain
merge could move `SUCCEEDED` back to `RUNNING`, or `SEARCHING` back to `ANALYZING_IMAGE`.

Solution:

- Classified updates as `snapshot`, `chart-search`, or `polling`.
- Rejected terminal regressions and backward in-progress stages for live/polling updates.
- Avoided guessing the order of unknown future stages so they cannot block later updates.
- Kept reconnect snapshots authoritative because the backend contract defines them as current DB
  state.

### PENDING was omitted from the in-progress model

The backend can initially publish a request wrapper as `PENDING + REQUEST_ACCEPTED`. Treating only
`RUNNING` as active could miss submission locking and polling for a newly accepted request.

Solution:

- Defined both `PENDING` and `RUNNING` as in-progress.
- Reused one helper for submission eligibility, active-request collection, and polling eligibility.
- Explicitly defined `SUCCEEDED`, `FAILED`, `CANCELLED`, and `NEEDS_INPUT` as terminal.

### One fallback boolean mixed stream health with message content

A valid snapshot could disable polling, then a message reload containing a RUNNING message could
enable the same boolean again. Stream health and the existence of active work are separate facts.

Solution:

- Introduced a `connecting`, `healthy`, `degraded`, `unavailable` stream state machine.
- Enabled polling only when the stream is degraded/unavailable and an in-progress request exists.
- Marked a connection degraded if no snapshot arrives within 10 seconds.
- Returned to healthy and cleaned up polling immediately after a valid snapshot.

### Same-thread message reloads recreated EventSource

The SSE effect depended on `messageListStatus`, so every message load closed and reopened the stream.
This created connection churn and redundant snapshot processing during normal use.

Solution:

- Tracked the thread whose initial message load completed using `messageListThreadId`.
- Based stream readiness on the selected thread being initialized, not transient loading status.
- Preserved the connection across same-thread reloads and cleaned it up only for thread changes or
  unmount.

## Third and Final Review Refactoring

This pass applied only contract mismatches and problems reproducible in ordinary operational flows.
It intentionally did not add duplicate guards for extremely unlikely cases such as a browser running
an already queued callback after `EventSource.close()`.

### An authoritative snapshot was merged with stale state

Reconnect snapshots represent complete current database state, but the client spread each snapshot
request over its previous value. Optional fields such as an old `errorCode`, `errorMessage`, or
completion timestamp could survive when omitted from the new snapshot.

Solution:

- Replace each request completely for `snapshot` events.
- Preserve partial merging only for live `chart-search` events.
- Added a contract test proving fields omitted by a later snapshot are removed.

### Thread-list responses could complete out of order

Unlike message loading, thread-list loading had no latest-request-wins policy. Overlapping refreshes
from terminal events or search completion could allow an older response to overwrite the latest
list.

Solution:

- Assigned an increasing sequence to every thread-list request.
- Applied list data, errors, and completion status only for the latest request.
- Included the pre-create thread-limit request in the same sequence policy.
- Added a hook test that completes two list responses in reverse order.

### The polling test did not wait for the real interval

The previous test waited only 25 ms after a snapshot, so it would still pass if the three-second
polling interval remained active.

Solution:

- Used fake timers to advance a full three seconds and prove polling remains stopped.
- Added coverage for polling starting only after the ten-second initial snapshot timeout.
- Verified that an initial `PENDING` request participates in timeout fallback polling.

### In-progress behavior still used RUNNING-only names

The logic handled both `PENDING` and `RUNNING`, while variables and helpers still said `running`.
They were renamed to `inProgress` so the code vocabulary matches the state model.

## Final Transition Rules

| Update source | Rule | Rationale |
| --- | --- | --- |
| `snapshot` | Apply current state authoritatively | Reconnect snapshots represent current DB state |
| `chart-search` | Reject terminal and stage regressions | Protect against delayed or duplicate events |
| `polling` | Reject terminal and stage regressions | Protect against late REST responses |

| Stream status | Polling behavior |
| --- | --- |
| `connecting` | Wait for snapshot |
| `healthy` | Disabled |
| `degraded` | Enabled only for PENDING/RUNNING requests |
| `unavailable` | Enabled only for PENDING/RUNNING requests |

## Tests and Verification

- `npm run test:sse:contract` covers snapshot replacement/live merging, reconnect preservation, malformed
  payloads, duplicate terminals, state/stage regression guards, PENDING handling, and REST/SSE races.
- `npm run test:sse:ui` covers same-thread connection preservation, thread-change cleanup, and the
  error-to-polling-to-snapshot lifecycle, snapshot timeout, and thread-list response races.
- `npm run typecheck`, `npm run lint`, and `npm run build` verify types, code quality, and production
  build output.

The remaining operational E2E check is to keep a search running on the blue instance, switch traffic
to green, and verify that automatic reconnect plus snapshot restores the same request. This depends
on deployment infrastructure and is not replaceable by frontend unit/integration tests.

## Connection-limit Follow-up

After adding the per-account SSE cap and Redis connection registry, native `EventSource.onerror`
could not distinguish `429 ACCOUNT_SSE_CONNECTION_LIMIT_EXCEEDED` from Redis-related `503`
responses. The current implementation parses SSE through a credentialed fetch response stream. It
reads the initial HTTP status and JSON machine code, renders distinct localized guidance, and keeps
the existing polling recovery for active requests. Reconnection follows the server `retry` value or
`Retry-After` and sends the latest SSE `id` as `Last-Event-ID`, preserving Blue/Green subscription
handoff.

Search-admission `429 ACCOUNT_SEARCH_RATE_LIMIT_EXCEEDED` is handled separately. The UI blocks both
button and handler resubmission during the `details.retryAfterSeconds` countdown, preserves the prompt
and image, and does not automatically retry the search.

## Logout Lifecycle Hardening

Previously, EventSource closed through React effect cleanup only after the backend logout request
succeeded and removed `authUser`. Because the backend may not immediately force-close existing
emitters during logout, the order is now:

```text
synchronously stop SSE/polling -> logout API -> clear auth state on success
                                           -> reconnect SSE on failure
```

- A cleanup callback runs synchronously before the logout API.
- A slow logout request no longer leaves the previous emitter open.
- An ordinary network failure preserves authentication and reconnects once.
- No complex retry loop or separate backoff was introduced.
- The complete current behavior is documented in `SSE_FRONTEND_LIFECYCLE.md`.
