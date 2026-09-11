# 차트 검색 SSE 블루그린 대응 리팩토링 기록

## 문서 목적

이 문서는 차트 검색 SSE를 블루그린 배포 환경에 맞추는 과정에서 발견한 문제와 여러 차례의
리팩토링 결과를 기록한다. 구현 계약은
`PROGRESSIVE_CHART_SEARCH_CONTRACT_ko.md`를 따르며, 이 문서는 계약 자체보다 프론트엔드의
설계 판단, 장애 가능성, 해결 방법과 검증 근거에 집중한다.

백엔드와의 계약 충돌은 없었다. 프론트엔드가 보완해야 했던 부분은 재연결 스냅샷을 권위 있는
상태로 취급하는 방법, 지연 이벤트와 REST 응답의 순서를 조정하는 방법, SSE 상태와 polling을
분리해 관리하는 방법이었다.

## 최초 구현에서 해결한 문제

기존 구현은 `chart-search` 단일 이벤트만 처리했고, 연결 오류가 나면 polling으로 전환했지만
재연결 후 상태를 복구하는 `snapshot`을 처리하지 않았다. 또한 이벤트 파싱, 상태 병합,
메시지 갱신과 부수 효과가 훅 안에 섞여 있었다.

다음과 같이 개선했다.

- 공통 SSE 클라이언트를 `src/modules/search/api/chartSearchStream.ts`로 분리했다.
- `EventSource`를 `withCredentials: true`로 생성해 세션 쿠키를 포함했다.
- 최초 연결과 자동 재연결 뒤 전달되는 `snapshot` 및 실시간 `chart-search` 이벤트를
  `requestId` 기준으로 멱등 조정했다.
- `server-restarting`과 `onerror`에서 연결을 닫지 않아 브라우저의 자동 재연결을 유지했다.
- 컴포넌트 unmount 또는 thread 변경 때만 명시적으로 연결을 닫았다.
- 유효한 snapshot을 받기 전이나 연결 오류 중에는 polling을 사용하고, 정상 snapshot 뒤에는
  polling을 해제했다.

이 변경으로 배포 중 기존 인스턴스가 연결을 종료해도 브라우저가 준비된 인스턴스에 다시
연결하고 DB 최신 상태를 복원할 수 있게 됐다.

## 1차 검수 후 리팩토링

### 문제 1: 늦게 끝난 메시지 조회가 SSE 최신 상태를 덮을 수 있음

메시지 REST 요청이 진행 중일 때 SSE로 완료 상태를 받은 뒤, 먼저 시작한 REST 응답이 늦게
도착하면 화면이 다시 과거 상태로 돌아갈 수 있었다. 서로 다른 thread의 응답 순서도 뒤집힐
수 있었다.

해결 방법:

- 메시지 조회마다 증가하는 sequence를 부여해 가장 최근 요청의 응답만 반영했다.
- 조회 시작 시점의 검색 상태와 응답 시점의 검색 상태를 비교했다.
- 조회 중 실제로 변경된 `requestId`에 대해서만 SSE 최신 상태를 REST 메시지에 다시 입혔다.
- 관련 없는 요청의 상태까지 무조건 덮지 않아 최신 REST 데이터도 보존했다.

개선 효과:

- thread 전환과 빠른 재조회에서 오래된 응답이 현재 화면을 오염시키지 않는다.
- SSE와 REST 중 하나를 무조건 우선하는 대신 요청별 변경 여부로 충돌을 해결한다.

### 문제 2: 동일한 terminal 이벤트가 부수 효과를 반복할 수 있음

자동 재연결이나 중복 전달로 이미 반영한 완료 이벤트를 다시 받으면 불필요한 렌더링,
메시지 재조회, thread 목록 재조회가 반복될 수 있었다.

해결 방법:

- 상태를 깊은 동등성으로 비교하고 실제 변경이 있을 때만 transition을 생성했다.
- thread/message 재조회는 실제 상태 전환이 확인된 경우에만 수행했다.
- 순수 상태 로직을 `src/modules/workspace/model/chartSearchMessageState.ts`로 분리했다.

개선 효과:

- 중복 이벤트가 상태와 네트워크 요청에 영향을 주지 않는 멱등 동작이 명확해졌다.
- React 훅과 무관하게 병합 및 부수 효과 판단을 단위 테스트할 수 있게 됐다.

## 2차 검수 후 리팩토링

### 문제 1: 지연 이벤트가 terminal 상태를 RUNNING으로 되돌릴 수 있음

서버 전환, 네트워크 지연 또는 polling 응답 순서 때문에 완료 뒤 과거 진행 이벤트가 도착할
수 있다. 단순 병합만 하면 `SUCCEEDED`가 `RUNNING`으로, `SEARCHING`이
`ANALYZING_IMAGE`로 퇴행할 수 있었다.

해결 방법:

- 업데이트 출처를 `snapshot`, `chart-search`, `polling`으로 구분했다.
- live/polling에서는 terminal 상태를 불변으로 취급하고 진행 stage의 역행을 거부했다.
- 알려지지 않은 미래 stage는 순서를 추측하지 않아 이후 업데이트를 막지 않도록 했다.
- 재연결 snapshot은 DB 최신 상태라는 계약에 따라 권위 있는 상태로 허용했다.

### 문제 2: 실제 초기 wrapper 상태인 PENDING을 진행 중으로 보지 않음

백엔드는 요청 접수 직후 request wrapper를 `PENDING + REQUEST_ACCEPTED`로 발행할 수 있다.
기존 프론트는 `RUNNING`만 진행 중으로 보아 전송 잠금이나 polling 대상에서 초기 요청을
누락할 수 있었다.

해결 방법:

- `PENDING`과 `RUNNING`을 공통 in-progress 상태로 정의했다.
- 전송 가능 여부, 진행 요청 수집, polling 대상 판단이 같은 헬퍼를 사용하도록 통일했다.
- terminal 상태는 `SUCCEEDED`, `FAILED`, `CANCELLED`, `NEEDS_INPUT`으로 명시했다.

### 문제 3: SSE 상태와 메시지 내용이 하나의 fallback boolean에 섞임

정상 snapshot으로 polling을 꺼도, 이어진 메시지 조회에 RUNNING 메시지가 있으면 같은
boolean이 다시 켜졌다. 반대로 SSE 장애와 화면에 진행 메시지가 있는지는 서로 다른 사실인데
한 변수로 표현되어 상태 전이가 불명확했다.

해결 방법:

- 연결 상태를 `connecting`, `healthy`, `degraded`, `unavailable` 상태 머신으로 분리했다.
- polling은 연결이 `degraded` 또는 `unavailable`이면서 진행 요청이 있을 때만 활성화했다.
- 연결 뒤 10초 동안 snapshot이 없으면 `degraded`로 전환해 무한 대기를 방지했다.
- 정상 snapshot 수신 시 즉시 `healthy`로 복구하고 polling을 정리했다.

### 문제 4: 같은 thread의 메시지 재조회마다 EventSource가 재생성됨

SSE effect가 `messageListStatus`에 의존해 메시지 로딩이 시작될 때마다 기존 연결을 닫고 새로
열었다. 이는 정상 사용 중에도 연결 churn과 불필요한 snapshot 재처리를 만들었다.

해결 방법:

- 첫 메시지 로드가 끝난 thread를 `messageListThreadId`로 별도 추적했다.
- SSE 연결 조건을 로딩 상태가 아닌 “선택 thread의 첫 메시지 로드 완료”로 변경했다.
- 같은 thread 재조회는 연결을 유지하고, thread 변경·unmount에서만 연결을 정리했다.

## 3차 최종 검수 후 리팩토링

이번 검수에서는 일반적인 운영 흐름에서 재현 가능한 문제와 계약 불일치만 반영했다.
`EventSource.close()` 뒤 이미 브라우저 이벤트 큐에 들어간 callback이 실행되는 경우처럼 발생
가능성이 매우 낮고 브라우저 수명주기 의미를 중복 방어하는 로직은 추가하지 않았다.

### 문제 1: 권위 있는 snapshot이 이전 상태와 합쳐짐

재연결 snapshot은 DB 최신 상태 전체를 나타내지만, 클라이언트 내부에서는 이전 request 위에
snapshot을 spread 병합하고 있었다. 새 snapshot에서 빠진 과거 `errorCode`, `errorMessage`,
완료 시각 같은 선택 필드가 남을 수 있어 권위 있는 상태라는 계약과 맞지 않았다.

해결 방법:

- `snapshot` request는 기존 값을 사용하지 않고 전체 교체한다.
- 실시간 `chart-search` 이벤트만 이전 상태와 부분 병합한다.
- 두 번째 snapshot에서 생략된 과거 필드가 제거되는 계약 테스트를 추가했다.

### 문제 2: thread 목록 응답 순서가 뒤집힐 수 있음

메시지 조회와 달리 thread 목록 조회에는 latest-request-wins 처리가 없었다. terminal 이벤트나
검색 완료 후 목록 갱신이 겹치면 먼저 시작한 오래된 응답이 최신 목록을 덮을 수 있었다.

해결 방법:

- 모든 thread 목록 조회에 증가 sequence를 부여했다.
- 가장 최근에 시작한 조회만 목록, 오류, 로딩 완료 상태를 반영한다.
- 새 thread 생성 전 제한 확인 조회도 같은 sequence에 참여하도록 통일했다.
- 두 응답을 역순으로 완료시키는 훅 테스트를 추가했다.

### 문제 3: 테스트가 polling interval 종료를 실제로 확인하지 않음

기존 테스트는 snapshot 뒤 25ms만 대기해 3초 polling interval이 남아 있어도 통과할 수 있었다.

해결 방법:

- fake timer로 snapshot 뒤 정확히 3초를 진행해 추가 polling이 없는지 검증한다.
- 최초 snapshot이 10초 동안 오지 않을 때만 polling이 시작되는 복구 timeout도 검증한다.
- 초기 상태가 `PENDING`인 요청도 timeout 뒤 polling 대상이 되는지 함께 확인한다.

### 문제 4: in-progress 로직의 이름이 RUNNING 전용으로 남음

로직은 `PENDING`과 `RUNNING`을 모두 처리하지만 변수와 함수는 `running`으로 명명되어 있었다.
이를 모두 `inProgress`로 변경해 상태 모델과 코드 이름을 일치시켰다.

## 최종 상태 전이 원칙

| 입력 출처 | 허용 원칙 | 이유 |
| --- | --- | --- |
| `snapshot` | 동일 request의 현재 상태를 권위 있게 반영 | 재연결 시 DB 최신 상태 계약 |
| `chart-search` | terminal 퇴행 및 진행 stage 역행 거부 | 지연·중복 이벤트 방어 |
| `polling` | terminal 퇴행 및 진행 stage 역행 거부 | 늦게 완료된 REST 응답 방어 |

| SSE 연결 상태 | polling 동작 |
| --- | --- |
| `connecting` | snapshot을 기다림 |
| `healthy` | 비활성 |
| `degraded` | PENDING/RUNNING 요청만 활성 |
| `unavailable` | PENDING/RUNNING 요청만 활성 |

## 테스트와 검증

- `npm run test:sse:contract`: snapshot 전체 교체/live 부분 병합, 자동 재연결 유지, 잘못된 payload,
  중복 terminal 이벤트, 상태·stage 퇴행 방지, PENDING 처리, REST/SSE race를 검증한다.
- `npm run test:sse:ui`: 같은 thread 재조회 시 연결 유지, thread 변경 시 cleanup,
  오류→polling→snapshot 복구, snapshot timeout, thread 목록 응답 race를 검증한다.
- `npm run typecheck`, `npm run lint`, `npm run build`로 타입, 코드 품질, 프로덕션 빌드를
  검증한다.

실제 운영 검증에서는 블루 인스턴스에 연결된 검색을 진행한 상태로 그린 인스턴스로 트래픽을
전환하고, 자동 재연결 뒤 snapshot으로 같은 request가 복구되는지 확인해야 한다. 이는 배포
인프라가 포함되는 E2E 항목이며 프론트 단위·통합 테스트의 대체 대상은 아니다.

## 연결 제한 후속 대응

계정당 SSE 연결 한도와 Redis 연결 레지스트리가 추가된 뒤에는 native `EventSource.onerror`만으로
`429 ACCOUNT_SSE_CONNECTION_LIMIT_EXCEEDED`와 Redis 관련 `503`을 구분할 수 없었다.
현재 구현은 credential 쿠키를 포함한 fetch 응답 스트림으로 SSE를 파싱한다. 최초 HTTP 상태와
JSON machine code를 읽어 서로 다른 한·영 안내를 표시하고, 진행 요청은 기존 polling으로
복구한다. 재연결은 서버 `retry` 또는 `Retry-After`를 따르며 마지막 SSE `id`를
`Last-Event-ID`로 보내 기존 Blue/Green 구독 인계 계약을 유지한다.

검색 접수의 `429 ACCOUNT_SEARCH_RATE_LIMIT_EXCEEDED`는 별도 제출 오류로 처리한다.
`details.retryAfterSeconds` 카운트다운 동안 버튼과 handler 재전송을 막고 입력 문구와 이미지를
유지하며 자동 검색 재시도는 하지 않는다.

## 로그아웃 생명주기 보강

기존에는 백엔드 로그아웃 요청이 성공해 `authUser`가 제거된 뒤 React effect cleanup으로
EventSource가 닫혔다. 백엔드가 기존 emitter를 로그아웃 즉시 강제 종료하지 않을 수 있으므로
종료 순서를 다음과 같이 변경했다.

```text
SSE/polling 동기 종료 -> 로그아웃 API -> 성공 시 인증 상태 제거
                                  -> 실패 시 SSE 재연결
```

- 연결 종료 callback을 로그아웃 API 전에 동기적으로 실행한다.
- 로그아웃 요청이 느려도 기존 emitter는 먼저 닫힌다.
- 일반적인 네트워크 실패 시 로그인 상태를 유지하고 한 번 재연결한다.
- 복잡한 재시도나 별도 backoff는 추가하지 않았다.
- 전체 현재 동작은 `SSE_FRONTEND_LIFECYCLE_ko.md`에 기록한다.
