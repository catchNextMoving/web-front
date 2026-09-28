# 차트 검색 SSE 프론트엔드 생명주기

## 목적과 범위

이 문서는 프론트엔드 관점에서 차트 검색 SSE 연결이 언제 생성되고, 어떤 이벤트로 화면을
갱신하며, 장애와 블루그린 배포 중 어떻게 복구하고, 언제 종료되는지를 전체 흐름으로 설명한다.

- 백엔드 payload와 상태 계약: `PROGRESSIVE_CHART_SEARCH_CONTRACT_ko.md`
- 구현 과정의 문제와 개선 기록: `SSE_BLUE_GREEN_FRONTEND_REFACTORING_ko.md`
- 이 문서: 현재 구현의 end-to-end 연결 생명주기와 운영 기준

관련 구현:

- `src/modules/search/api/chartSearch.ts`: 검색 요청 polling API; 공통 제한시간·취소·401 처리는 `src/shared/api/request.ts` 사용
- `src/modules/search/api/chartSearchStream.ts`: fetch 기반 SSE 연결·재연결, HTTP 오류 분류, payload 검증, snapshot/live 상태 보관
- `src/modules/workspace/model/chartSearchMessageState.ts`: 멱등 병합과 상태 퇴행 방지
- `src/modules/search/model/useChartSearchRealtime.ts`: React 전송 수명주기, polling, 연결 종료
- `src/modules/workspace/model/useWorkspaceSearchFlow.ts`: 검색 상태와 워크스페이스 메시지 병합
- `src/modules/auth/model/useAuthFlow.ts`: 로그아웃 API 전후 수명주기 callback 실행
- `src/app/App.tsx`: 차트 검색 실시간 연결과 인증 로그아웃 순서 조립

## 전체 흐름

```text
워크스페이스 진입 및 인증 확인
  -> thread 선택
  -> 해당 thread의 최초 메시지 조회 완료
  -> credential 쿠키를 포함한 fetch SSE 스트림 생성
  -> 최초 snapshot 수신 및 DB 최신 상태 반영
  -> chart-search 실시간 이벤트 수신
  -> 메시지 contentJson 및 thread 목록 갱신
  -> 오류 시 Retry-After 기반 스트림 재연결 + polling fallback
  -> 재연결 snapshot 수신 후 polling 종료
  -> thread 변경, 화면 종료 또는 로그아웃 전에 AbortController로 연결 종료
```

## 1. 연결 생성 조건

다음 조건을 모두 만족할 때만 SSE를 연결한다.

- 현재 페이지가 `workspace`
- `isAuthenticated=true`
- `selectedThreadId`가 존재
- 선택 thread의 최초 메시지 조회가 끝나 `messageListThreadId`와 일치
- 브라우저가 `fetch` 응답 스트림과 `TextDecoder`를 지원

메시지를 먼저 조회하는 이유는 SSE의 `assistantMessageId`가 가리키는 ASSISTANT 메시지를
화면에 준비하기 위해서다. 같은 thread의 메시지를 다시 조회하는 동안에는 기존 SSE 연결을
유지한다.

연결 endpoint:

```text
GET {VITE_API_BASE_URL}/api/v1/chart-search/stream?threadId={threadId}
```

생성 옵션:

```ts
fetch(url, {
  cache: 'no-store',
  credentials: 'include',
  headers: { Accept: 'text/event-stream' },
  signal,
})
```

세션 인증은 쿠키로 처리한다. SSE는 상태를 변경하지 않는 GET 연결이므로
`X-XSRF-TOKEN` 헤더 대상이 아니다. fetch 연결은 최초 HTTP 상태와 JSON 오류 본문을 읽고,
재연결에는 마지막 SSE `id`를 `Last-Event-ID` 헤더로 전달한다. 운영/로컬 CORS는 credential
쿠키와 `Last-Event-ID`를 허용해야 한다.

## 2. 최초 snapshot

백엔드는 최초 연결과 재연결 직후 선택 thread의 DB 최신 상태를 `snapshot`으로 보낸다.

```text
event: snapshot
data: { threadId, serverTime, requests }
```

- 최대 50개 최신 request를 수신한다.
- `requestId`로 각 request를 식별한다.
- snapshot request는 이전 상태와 합치지 않고 전체 교체한다.
- `assistantMessageId`로 ASSISTANT 메시지를 찾아 `assistantContentJson`을 반영한다.
- 정상 snapshot을 받으면 연결 상태를 `healthy`로 바꾸고 polling을 종료한다.

snapshot은 재연결된 인스턴스가 DB에서 읽은 권위 있는 현재 상태다. 기존 브라우저 메모리보다
우선한다.

## 3. 실시간 chart-search 이벤트

검색 진행 중 백엔드는 다음 이벤트를 발행한다.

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

실시간 이벤트는 같은 `requestId`의 이전 상태와 부분 병합한다. 대표 진행 순서는 다음과 같다.

```text
PENDING / REQUEST_ACCEPTED
  -> RUNNING / ANALYZING_IMAGE
  -> RUNNING / INPUT_PATTERN_READY
  -> RUNNING / SEARCHING
  -> SUCCEEDED / COMPLETED
```

`inputPattern`이 먼저 준비되면 최종 결과 전에도 같은 ASSISTANT 메시지에 입력 패턴 카드를
표시한다. `SUCCEEDED`에서는 `inputPattern`과 `resultSet`을 함께 표시한다.

## 4. 멱등성과 순서 보정

SSE, REST message 조회, polling 응답은 서로 다른 순서로 도착할 수 있다.

- 동일 payload 재수신은 transition을 만들지 않는다.
- terminal 상태 뒤 지연 도착한 PENDING/RUNNING 상태는 무시한다.
- 알려진 진행 stage의 역행은 무시한다.
- 알 수 없는 미래 stage는 순서를 추측하지 않는다.
- snapshot은 권위 있게 적용하고 live/polling에만 퇴행 방지를 적용한다.
- 메시지와 thread 목록 REST 조회는 latest-request-wins sequence를 사용한다.
- 메시지 조회 중 SSE가 바뀐 request만 REST 응답에 최신 상태를 다시 입힌다.
- 단, `NEEDS_INPUT` + `IMAGE_REPLACEMENT_REQUIRED`는 조회 중 변경 여부와 관계없이 알려진 상태를 다시 적용한다. 늦은 REST 응답이 거절된 첨부나 검색 대기를 복원하지 않게 하기 위함이다.

terminal 상태:

```text
SUCCEEDED, FAILED, CANCELLED, NEEDS_INPUT
```

실제 transition이 있을 때만 React 메시지 갱신과 필요한 REST 재조회를 실행한다.

일반 추가 정보 요청은 `NEEDS_INPUT` + `SEARCH_NEEDS_INPUT` + `missing_chart_metadata` warning으로
식별한다. live SSE, polling, 재접속 snapshot, 대화 이력의 구조화된 `contentJson`을 같은 경로에서
렌더링하고, 표준 `missingFields`만 현재 언어의 필드명으로 표시한다. 레거시 alias는 입력 경계에서
정규화하며 서버 문구와 알 수 없는 필드는 사용자에게 노출하지 않는다.

이미지 재첨부 요청은 `stage=ANALYZING_IMAGE`여도 로딩과 해당 요청의 polling을 종료한다.
`userMessageId`에 해당하는 USER 메시지의 IMAGE 첨부와 열린 확대 미리보기를 제거하고 한·영
재첨부 안내를 표시한다. 새 이미지는 기존 업로드 흐름으로 전송하며 thread의 SSE 연결은 유지한다.
서버는 거절된 첨부 조회에 404를 반환하고 새로고침 후 이력에서도 첨부를 제외한다.

검색 실행기 worker와 대기열이 모두 찬 요청은 `FAILED` + `SEARCH_CAPACITY_EXCEEDED`로 종결된다.
이 코드는 live `chart-search`, polling, 재연결 snapshot 모두 공통 메시지 병합·렌더링 경로에서
한·영 혼잡 안내로 변환한다. 백엔드 진단 문구를 노출하거나 작성 중인 프롬프트·새 선택 이미지를
지우지 않으며, 자동 재제출이나 즉시 재시도를 수행하지 않는다. 알 수 없는 코드는 계속
`UNKNOWN_SEARCH_ERROR` 안내로 처리한다.

## 5. 연결 상태와 polling fallback

| 상태 | 의미 | Polling |
| --- | --- | --- |
| `connecting` | 최초 또는 재개 연결의 snapshot 대기 | 비활성 |
| `healthy` | 유효한 snapshot 수신 | 비활성 |
| `degraded` | 연결 오류 또는 10초 snapshot timeout | 활성 |
| `unavailable` | fetch 응답 스트림 미지원 | 활성 |

`degraded` 또는 `unavailable`이면서 화면에 PENDING/RUNNING request가 있을 때 3초마다 다음
endpoint를 조회한다.

```text
GET /api/v1/chart-search/requests/{requestId}
```

polling은 SSE를 영구 대체하는 수단이 아니다. fetch 스트림은 서버가 보낸 `retry` 또는 오류
응답의 `Retry-After` 이후 다시 연결하며, 유효한 snapshot을 받으면 polling interval과 화면의
fallback 안내를 즉시 정리한다.

최초 연결 오류는 HTTP 상태와 machine code로 구분한다.

| 응답 | 화면 안내 | 동작 |
| --- | --- | --- |
| `429 ACCOUNT_SSE_CONNECTION_LIMIT_EXCEEDED` | 실시간 연결 제한 및 다른 탭 종료 안내 | polling으로 전환하고 `Retry-After` 뒤 재연결 |
| `503 SSE_CONNECTION_REGISTRY_UNAVAILABLE`, `SSE_CONNECTION_UNAVAILABLE` | 실시간 연결 서비스 일시 장애 안내 | polling으로 전환하고 `Retry-After` 뒤 재연결 |
| 네트워크·payload 오류 또는 snapshot timeout | 실시간 연결 불안정 안내 | polling으로 전환하고 제한된 간격으로 재연결 |

따라서 계정당 4개 연결 초과와 Redis 연결 레지스트리 장애를 같은 `onerror`로 추측하지 않는다.

## 6. 블루그린 배포 중 복구

```text
브라우저 --SSE--> Blue
  -> Blue가 server-restarting 발행 또는 연결 종료
  -> 프론트는 활성 수명주기를 종료하지 않음
  -> 마지막 SSE id를 보존하고 재연결 대기
  -> 연결 상태 degraded, 진행 request polling 시작
  -> 트래픽이 Green으로 전환
  -> 브라우저 --SSE--> Green 재연결, Last-Event-ID 전달
  -> Green이 DB 최신 snapshot 발행
  -> 프론트가 snapshot 반영, 상태 healthy
  -> polling 종료
```

`server-restarting`과 일시적 읽기 오류는 명시적 종료 사유가 아니다. 현재 요청은 끝나더라도
같은 연결 수명주기 안에서 대기 후 재연결하고, 서버 이벤트 ID로 기존 구독 소유권을 인계한다.

백엔드는 SSE 발행 전에 request와 ASSISTANT 메시지 상태를 DB에 저장해야 한다. 그래야 다른
인스턴스가 동일 상태를 snapshot과 polling endpoint로 복구할 수 있다.

## 7. 명시적 종료 조건

| 상황 | fetch SSE 스트림 | Polling |
| --- | --- | --- |
| 같은 thread 메시지 재조회 | 유지 | 현재 연결 상태에 따라 유지 |
| `server-restarting`, 일시적 읽기 오류 | 같은 수명주기에서 대기 후 재연결 | 필요 시 활성 |
| 다른 thread 선택 | 기존 AbortController 취소, 새 연결 생성 | 기존 interval 종료 |
| 새 분석 시작, 선택 thread 삭제 | 취소 | 종료 |
| workspace 이탈, 컴포넌트 unmount | 취소 | 종료 |
| 인증 상실 또는 세션 만료 | effect cleanup에서 취소 | 종료 |
| 사용자 로그아웃 | API 요청 전에 동기적으로 취소 | API 요청 전에 종료 |

일반 effect cleanup은 timeout을 정리한 뒤 `disconnect()`를 호출하며, 최종적으로
`AbortController.abort()`가 실행된다.

## 8. 로그아웃 순서

현재 백엔드는 로그아웃으로 HTTP 세션을 삭제하지만 이미 열린 사용자 SSE emitter를 즉시 모두
강제 종료하지 않을 수 있다. 따라서 프론트가 백엔드 로그아웃 요청 전에 연결을 닫는다.

```text
로그아웃 클릭
  -> suspendRealtimeForLogout()
     -> fetch SSE AbortController.abort()
     -> polling interval clear
  -> POST /api/v1/auth/logout
  -> 성공: authUser 제거
  -> 실패: resumeRealtimeAfterLogoutFailure()
     -> 선택 thread SSE 재연결
```

`beforeRequest` callback은 `logout()` 호출보다 먼저 동기적으로 실행된다. 따라서 백엔드 요청이
느리더라도 기존 emitter를 먼저 종료한다. 네트워크 실패는 일반적인 운영 오류이므로 실패 시
로그인 상태를 유지하면서 실시간 연결을 한 번 다시 생성한다. 추가 재시도 정책이나 복잡한
backoff를 로그아웃 흐름에 별도로 두지 않는다. 생성된 SSE 수명주기 내부의 제한된 재연결 정책은
그대로 적용된다.

백엔드가 향후 로그아웃 시 사용자별 SSE emitter를 모두 닫더라도 프론트 선제 종료는 중복
안전한 정리 동작으로 유지할 수 있다.

## 9. 프론트와 백엔드 책임

프론트:

- credential 쿠키를 포함한 fetch SSE 스트림 생성
- snapshot/live/polling 상태 조정과 화면 반영
- HTTP 429/503 구분과 `Retry-After`/`Last-Event-ID` 기반 재연결
- lifecycle 변경과 로그아웃 전 연결/interval 정리

백엔드:

- 인증된 thread만 구독 허용
- DB 저장 후 SSE 발행
- 최초/재연결 snapshot 제공
- `server-restarting` 이후 새 인스턴스가 연결받을 수 있는 배포 구성
- 가능하면 로그아웃 시 해당 사용자의 emitter 일괄 종료

## 10. 검증

- `scripts/search/chart-search-sse.test.ts`: credential URL, snapshot/live, payload 검증, 재연결 유지
- `scripts/workspace/workspace-search-flow.test.tsx`: thread 변경, polling, timeout, 검색 실행 용량 실패의 live/snapshot/polling 동일 처리, 로그아웃 suspend/resume
- `scripts/auth/auth-logout-flow.test.tsx`: realtime close가 로그아웃 API보다 먼저 실행되는 순서와 실패 복구
- 실제 배포 E2E: 진행 중 검색을 Blue에서 시작하고 Green 전환 후 snapshot 복구 확인
