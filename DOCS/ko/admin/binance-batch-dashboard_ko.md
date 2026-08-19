# Binance 일일 배치 어드민 대시보드

최종 갱신일: 2026-08-19

## 목적과 진입 경로

Binance 일일 배치 어드민은 실제 Spring Batch 실행, UTC 대상일별 처리 결과, 심볼별 작업 결과,
심볼의 현재 지원 상태를 조회하고 선택한 UTC 하루의 배치를 수동 요청하는 운영 화면이다.

- 어드민 홈: `/admin`
- Binance 일일 배치: `/admin/batch/binance`
- API 기본 경로: `/api/v1/admin/batch/binance`
- 권한: 로그인한 `ADMIN` 사용자만 접근 가능

이 화면은 Binance API를 브라우저에서 직접 호출하지 않는다. 모든 값은 Spring Boot 백엔드의 어드민
조회 API에서 읽는다.

## 데이터 단위

혼동을 피하기 위해 다음 단위를 분리해서 사용한다.

| 단위 | 의미 | 날짜 기준 | 시간 필드 |
| --- | --- | --- | --- |
| 실제 배치 실행 | `runDailyMarketDataPipelineJob` 한 번의 Spring Batch 실행 | `startedAt`의 KST 날짜인 `executedOn` | 실행 전체는 `execution.durationMs` |
| UTC 대상일 run | 특정 UTC 캔들 날짜와 scope의 장기 누적 처리 상태 | `targetDay` | 연결된 실행 대상 스냅샷의 `run.targetDurationMs` |
| 실행 안의 대상일 | 한 실제 실행이 계획한 각 UTC 대상일의 스냅샷 | `targets[].targetDay` | 대상일별로 `targets[].durationMs` |
| 현재 심볼 상태 | 조회 시점의 최신 지원 상태 | 날짜 필터 없음 | 응답의 `asOf`가 기준 시각 |
| 대상일별 심볼 변경 | 특정 UTC 대상일 처리 중 발생한 신규·미지원 확정 이력 | 이벤트의 `targetDay` | 이벤트의 `occurredAt` |
| 수동 실행 요청 | 운영자가 지정한 하루·시장·기준봉·심볼의 실행 조건과 요청 상태 | 요청의 `targetDay` | 요청의 생성·시작·완료 시각 |

`execution.durationMs`와 대상일별 시간은 같은 값이 아니다. 여러 대상일을 한 실행에서 처리하면 실행 전체
시간에는 모든 대상일과 실행 오버헤드가 포함된다. 날짜별 카드의 `targetDurationMs`는 백엔드가 실행 대상
스냅샷에서 조회해 제공하고, 실행 상세에서는 `targets[].durationMs`를 사용한다. 실행 전체 시간을
날짜별 카드에 재사용하지 않는다.

## 화면 구성

### 공통 영역

- 현재 수행 중인 실행이 있을 때만 `현재 수행 중인 배치` 카드를 표시한다.
- 카드에는 현재 UTC 대상일, 현재 단계, 완료/계획 대상일 수, 시작 시각을 표시한다.
- 현재 실행이 없으면 큰 빈 카드를 만들지 않고 `현재 실행 없음` 중립 배지를 표시한다.
- `상태 코드 안내`는 제목 옆 버튼으로 열고 모달로 표시한다.
- 수동 새로고침과 마지막 갱신 시각을 제공한다. 자동 polling은 하지 않는다.

### 실제 배치 실행

기본 탭이다. 기본 날짜는 오늘 KST이며 `오늘`, 이전/다음 날짜, 달력, `전체` 조회를 지원한다.

- `GET /executions/current`: 현재 수행 중인 실행
- `GET /executions?executedOn=&page=1&size=20`: 실제 실행 이력
- 실행 카드는 실행 ID, 단일/복수 대상일 여부, 실행 상태, 대상일 수, 시작 시각, 실행 전체 소요시간을 표시한다.
- `triggerType`으로 자동/수동 배지를 표시하고, 수동 실행이면 `manualRequestId`를 수동 요청 상세와 연결한다.
- 카드를 펼치면 계획 대상일별 상태, `REQUESTED`/`BACKLOG`, 대상일별 처리시간과 시작·완료 시각을 표시한다.
- 대상일을 선택하면 `UTC 대상일 상세` 탭으로 이동한다.

`REQUESTED`는 실행 요청의 기준일이고 `BACKLOG`는 같은 실행에서 함께 복구하도록 계획한 과거 대상일이다.
계획 대상일 목록은 실행 시작 시 저장된 스냅샷을 사용하며 run 목록에서 역산하지 않는다.

### 수동 실행

세 번째 탭에서 자동 배치와 별도로 UTC 하루의 배치를 요청하고 요청 상태를 확인한다.

- `POST /manual-requests`: 수동 실행 요청
- `GET /manual-requests?page=1&size=20`: 요청 이력
- `GET /manual-requests/{requestId}`: 요청 상세
- 기본값은 시장 `SPOT`, `USD_M_FUTURES` 전체와 기준봉 `5m`, `1h`, `1d` 전체다.
- 대상일은 오늘 UTC보다 이전이어야 한다. 기본 심볼 모드는 `EXPLICIT`이며 쉼표·공백·줄바꿈으로 심볼을 하나 이상 입력한다.
- `ALL` 모드는 선택 시장의 USDT 카탈로그 전체를 대상으로 하며 `symbols: []`를 전송한다. 심볼 입력을 비활성화하고 대규모 실행 경고를 표시한다.
- `ALL`에는 현재 비거래 심볼도 포함된다. 해당 날짜 ZIP이 없는 심볼은 상세 상태에 남고 준비된 심볼은 계속 처리된다.
- `5m`은 `5m, 15m, 30m`, `1h`는 `1h, 2h, 4h, 6h, 8h, 12h`, `1d`는 `1d, 3d, 1w`를 생성한다.
- 실행 전에 대상일, 시장, 정규화된 심볼, 생성될 전체 봉을 확인 영역에 표시한다.
- 실행 사유는 선택값이며 최대 500자다. quote asset은 백엔드가 `USDT`로 고정하므로 전송하지 않는다.
- 요청 중에는 버튼을 비활성화해 중복 요청을 막고, 성공하면 반환된 request ID의 상세를 조회한다.
- 지원 상태는 `QUEUED`, `LAUNCH_REQUESTED`, `LAUNCH_FAILED`, `WAITING_FOR_LOCK`, `RUNNING`, `COMPLETED`, `FAILED`다.
- 요청 이력과 상세에는 `symbolSelectionMode`를 개별 심볼/전체 심볼 배지로 구분한다.
- `WAITING_FOR_LOCK`은 다른 자동 또는 수동 배치가 실행 중인 정상 대기 상태다.
- 자동 polling 없이 화면 진입, 필터·페이지 변경, 명시적 새로고침 때만 조회한다.

### UTC 대상일 상세

기본 날짜는 어제이며 `어제`, 이전/다음 날짜, 달력, `전체` 조회를 지원한다.

- `GET /runs?targetDay=&page=1&size=20`: 대상일 run 목록
- `GET /runs/{runId}`: 선택 run의 집계와 처리량
- `GET /runs/{runId}/symbols?...&page=1&size=50`: 심볼 작업
- `GET /symbol-runs/{symbolRunId}`: 심볼 작업 상세
- `GET /symbol-lifecycle/events/summary?targetDay=`: 심볼 변경 건수. 전체 조회에서는 `targetDay` 생략
- `GET /symbol-lifecycle/events?targetDay=&eventType=&page=1&size=20`: 심볼 변경 목록. 전체 조회에서는 `targetDay` 생략

날짜별 실행 카드의 `날짜 처리시간`은 해당 run과 연결된 실행 대상 스냅샷의 `targetDurationMs`다.
날짜 run의 legacy 단계 시각으로 이 값을 계산하지 않는다. 심볼 작업은 상태, 시장,
심볼명으로 조회하며 `미완료`는 프론트에서 현재 페이지만 거르는 대신 서버에
`statusGroup=UNFINISHED`를 보낸다. `UNFINISHED`는 `COMPLETED`가 아닌 모든 상태다.

심볼 작업 행을 선택하면 같은 행 바로 아래에 상세를 펼친다. 상세에는 단계별 시작·완료 시각,
파일 확인·적재 상태, 실패 단계와 오류 메시지를 표시한다.

날짜별 심볼 변경은 다음 이벤트만 다룬다.

- `NEW`: 해당 run에서 처음 생성된 심볼
- `UNSUPPORTED_COMPLETED`: 해당 run에서 미지원이 확정된 심볼

이벤트 건수는 최신 심볼 상태 건수와 합산하지 않는다.

### 심볼 생명주기

화면 하단에는 선택 날짜와 무관한 최신 심볼 상태를 항상 표시한다.

- `GET /symbol-lifecycle/current/summary?assetClass=crypto&exchange=BINANCE`
- `GET /symbol-lifecycle/current?assetClass=crypto&exchange=BINANCE&category=&page=1&size=98`
- 기본 필터: 자산군 `crypto`, 거래소 `BINANCE`, 상태 `ALL`
- 지원 상태: `ACTIVE`, `NOT_TRADING`, `UNSUPPORTED_CANDIDATE`, `UNSUPPORTED_COMPLETED`
- `ACTIVE`는 provider 상태가 `TRADING`인 거래 가능 심볼이다.
- `NOT_TRADING`은 `BREAK`, `HALT`, `UNKNOWN` 상태의 비거래 심볼이며 `PROVIDER_NOT_TRADING` 사유 코드를 사용한다.
- 요약에서 `activeSymbolCount`는 거래 가능, `notTradingSymbolCount`는 비거래 건수로 분리해 표시한다.
- `NEW`는 현재 상태가 아니라 대상일별 이벤트이므로 이 영역에 포함하지 않는다.
- 응답의 `asOf`와 `observationZone`으로 최신 상태의 기준 시각을 표시한다.

## 요청과 상태 관리

탭 전환 시 필요한 API만 조회한다.

| 영역 | 항상 조회 | 실제 실행 탭 | UTC 대상일 탭 | 수동 실행 탭 |
| --- | --- | --- | --- | --- |
| 현재 실행 | O | - | - | - |
| 현재 심볼 상태 | O | - | - | - |
| 실행 이력 | - | O | - | - |
| run·심볼 작업·대상일 이벤트 | - | - | O | - |
| 수동 요청 이력·선택 상세 | - | - | - | O |

- 필터 변경과 페이지 이동은 해당 목록만 다시 조회한다.
- 상단 새로고침은 공통 영역과 현재 활성 탭을 갱신한다.
- 각 비동기 영역은 `loading`, `error`, `empty`, `success` 상태를 독립적으로 가진다.
- 실패한 영역은 그 영역의 재시도 버튼으로 다시 조회한다.
- 요청 제한 시간은 15초이며, 컴포넌트 해제나 필터 변경 시 이전 요청을 취소한다.
- 401은 세션 만료 흐름으로 전달하고 403은 어드민 접근 불가 화면으로 표시한다.
- 백엔드 오류 메시지는 HTML로 해석하지 않고 일반 텍스트로 렌더링한다.

## 프론트 모듈 경계

- `src/pages/AdminBinanceBatchPage.tsx`: 페이지 조합, 포매터, 접근 제어 화면
- `src/lib/api/adminBatch.ts`: 외부 import를 유지하는 API 클라이언트와 배럴
- `src/lib/api/adminBatchTypes.ts`: 실행, 대상일 run, 심볼 run, 생명주기 계약 타입
- `src/lib/api/adminBatchParsers.ts`: 백엔드 응답의 런타임 검증과 변환
- `src/features/adminBatch/useAdminBatchExecutions.ts`: 현재 실행과 실제 실행 이력
- `src/features/adminBatch/useAdminBatchRuns.ts`: 대상일 run 목록과 선택 상세
- `src/features/adminBatch/useAdminBatchSymbolRuns.ts`: 선택 run의 심볼 목록과 심볼 상세
- `src/features/adminBatch/useAdminLifecycleEvents.ts`: 대상일별 또는 전체 심볼 변경 이벤트
- `src/features/adminBatch/useAdminBatchTargetDay.ts`: 대상일 관련 세 훅의 조합
- `src/features/adminBatch/useAdminBatchManualRequests.ts`: 수동 요청 생성, 이력과 선택 상세
- `src/features/adminBatch/adminBatchManual.ts`: 입력 정규화, 생성 봉 계산과 검증
- `src/features/adminBatch/useAdminSymbolLifecycle.ts`: 최신 심볼 상태
- `src/features/adminBatch/useAdminBatchDashboard.ts`: 세 영역 조합과 공통 새로고침
- `src/features/adminBatch/components`: 영역별 표시 컴포넌트
- `src/features/adminBatch/AdminBatchDashboard.module.css`: 페이지 셸, 공통 패널, 대상일 작업 스타일
- `src/features/adminBatch/components/*.module.css`: 실행, 내비게이션, 현재 심볼 등 컴포넌트 전용 스타일
- `src/i18n/adminBatch.ts`: 한국어·영어 사용자 문구

페이지 컴포넌트에서 직접 API를 호출하거나, 실제 실행과 대상일 run의 상태를 하나의 서버 상태로
합치지 않는다.

## 백엔드 계약 전제와 주의사항

- 과거 데이터는 새 필드가 도입되기 전에 생성되었을 수 있으므로 시간과 진행 필드가 `null`일 수 있다.
- 프론트는 새 계약만 사용하며 폐기된 `observedOn` 기반 심볼 조회를 지원하지 않는다.
- 백엔드 목록 `size` 최대값은 100이다. 현재 심볼 상태는 한 페이지에 98개를 요청한다.
- 실행 상태, 실행 단계, 실행 대상일 상태, 날짜 run 상태, 심볼 run 상태는 서로 다른 타입으로 검증한다.
- 실제 실행의 `triggerType`은 `AUTOMATIC` 또는 `MANUAL`이며 수동 실행만 `manualRequestId`를 가진다.
- 실행 단계는 `PREPARING`, `PROCESSING_TARGET`, `COORDINATING`, `FINALIZING`만 허용한다.
- 실행 대상일 상태는 run 상태 외에 `PLANNED`, `PROCESSING_TARGET`을 허용한다.
- `INGESTING`은 날짜 run과 심볼 run 상태로만 사용하며 실행 단계로 해석하지 않는다.
- 날짜 run의 `targetDurationMs`와 이벤트 API의 선택적 `targetDay`는 백엔드 기준 계약에 반영되어 있다.
- `featureRowCount`는 응답 검증과 타입에는 포함하지만 화면에는 별도 합계로 표시하지 않는다.

백엔드의 기준 문서는
`backend/weasel/DOCS/ko/batch/daily-binance-batch-admin_ko.md`다. API 변경 시 백엔드 계약 문서와 이 문서를
같이 갱신한다.

## 검증

```powershell
npm.cmd run test:admin
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
```

`test:admin`은 Node 기반 API 계약 테스트와 Vitest/jsdom 기반 날짜 필터·심볼 상세·수동 실행 상호작용 테스트를
연속으로 실행한다.

수동 확인 항목:

1. `/admin`에서 Binance 일일 배치 화면으로 이동한다.
2. 실제 실행 날짜와 전체 조회를 반복해서 전환해도 목록이 사라지지 않는다.
3. 복수 대상일 실행을 펼쳤을 때 각 대상일의 시간과 실행 전체 시간이 구분된다.
4. 대상일 상세에서 `미완료` 필터와 심볼 상세 행 펼치기가 동작한다.
5. 날짜별 심볼 변경과 최신 심볼 상태가 서로 다른 영역과 기준으로 표시된다.
6. 각 영역의 로딩, 빈 결과, 오류, 재시도 상태를 확인한다.
7. 수동 실행 기본 선택값, 생성 봉 미리보기, 중복 클릭 방지와 요청 이력 상세 연결을 확인한다.
