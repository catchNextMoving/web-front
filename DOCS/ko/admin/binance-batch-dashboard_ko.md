# Binance 배치 어드민 대시보드

최종 갱신일: 2026-09-05

## 목적과 진입 경로

Binance 배치 어드민은 등록된 모든 Spring Batch Job 실행과 일일 배치의 UTC 대상일·심볼·파일 상세,
월별 누락복구 상태, 심볼의 현재 지원 상태를 조회하고 선택한 UTC 하루 또는 과거 월의 배치를 수동 요청하는 운영 화면이다.

- 어드민 홈: `/admin`
- Binance 배치 운영: `/admin/batch/binance`
- API 기본 경로: `/api/v1/admin/batch/binance`
- 권한: 로그인한 `ADMIN` 사용자만 접근 가능

이 화면은 Binance API를 브라우저에서 직접 호출하지 않는다. 모든 값은 Spring Boot 백엔드의 어드민
조회 API에서 읽는다.

## 데이터 단위

혼동을 피하기 위해 다음 단위를 분리해서 사용한다.

| 단위 | 의미 | 날짜 기준 | 시간 필드 |
| --- | --- | --- | --- |
| 공통 Job 실행 | Spring Batch metadata에 기록된 모든 Binance Job 실행 | `startedAt`의 KST 날짜인 `executedOn` | Job 전체는 `durationMs` |
| 실제 배치 실행 | `runDailyMarketDataPipelineJob` 한 번의 Spring Batch 실행 | `startedAt`의 KST 날짜인 `executedOn` | 실행 전체는 `execution.durationMs` |
| UTC 대상일 run | 특정 UTC 캔들 날짜와 scope의 장기 누적 처리 상태 | `targetDay` | 연결된 실행 대상 스냅샷의 `run.targetDurationMs` |
| 실행 안의 대상일 | 한 실제 실행이 계획한 각 UTC 대상일의 스냅샷 | `targets[].targetDay` | 대상일별로 `targets[].durationMs` |
| 현재 심볼 상태 | 조회 시점의 최신 지원 상태 | 날짜 필터 없음 | 응답의 `asOf`가 기준 시각 |
| 대상일별 심볼 변경 | 특정 UTC 대상일 처리 중 발생한 신규·미지원 확정 이력 | 이벤트의 `targetDay` | 이벤트의 `occurredAt` |
| 수동 실행 요청 | 운영자가 지정한 일일 또는 월별 범위와 요청 상태 | `periodType`에 따른 `targetDay` 또는 `targetMonth` | 요청의 생성·시작·완료 시각 |
| 월별 복구 상태 | 대상 월과 심볼별로 재개 가능한 현재 복구 task 상태 | `targetMonth` | task 단계별 완료 시각 |

`execution.durationMs`와 대상일별 시간은 같은 값이 아니다. 여러 대상일을 한 실행에서 처리하면 실행 전체
시간에는 모든 대상일과 실행 오버헤드가 포함된다. 날짜별 카드의 `targetDurationMs`는 백엔드가 실행 대상
스냅샷에서 조회해 제공하고, 실행 상세에서는 `targets[].durationMs`를 사용한다. 실행 전체 시간을
날짜별 카드에 재사용하지 않는다.

## 화면 구성

### 공통 영역

- `전체 배치` 탭에서는 `/job-executions/current`가 반환한 현재 Job 전체를 표시한다.
- 기존 세 탭에서는 `/executions/current`의 일일 현재 실행 카드와 기존 표시값을 유지한다.
- 현재 실행이 없으면 큰 빈 카드를 만들지 않고 작은 중립 배지를 표시한다.
- `상태 코드 안내`는 제목 옆 버튼으로 열고 모달로 표시한다.
- 수동 새로고침과 마지막 갱신 시각을 제공한다. 자동 polling은 하지 않는다. 개별 목록·상세 조회나 수동 요청 제출이
  진행 중이어도 상단 새로고침 버튼은 잠그지 않으며, 다시 누르면 활성 영역 조회를 재시작한다.

### 전체 배치

기본 탭이다. 기본 날짜는 오늘 KST이며 `오늘`, 이전/다음 날짜, 달력, `전체` 조회를 지원한다.

- `GET /job-executions/current`: 현재 `STARTING`, `STARTED`, `STOPPING`인 모든 Job
- `GET /job-executions?executedOn=&jobName=&status=&page=1&size=20`: 공통 실행 이력
- `GET /job-executions/{executionId}`: step과 Job 종류별 상세
- 목록은 Job 이름·종류·분류, 자동/수동, 원본·운영 상태, 시간, step 진행과 실제 운영 처리량을 표시한다.
- `effectiveStatus=COMPLETED_WITH_WARNINGS`는 완전 완료와 구분되는 저채도 초록색 배지로 표시하지만
  `status` 필터로 전송하지 않는다.
- 실행 또는 step의 `metricsAvailable=false`이면 실행 결과는 유지하고 세부 메트릭 판독 경고를 표시한다.
- 실행 카드를 선택하면 같은 카드 바로 아래에 상세를 펼친다.
- 일일 Job 상세 응답의 `dailyExecution.targets[].targetDay`를 날짜순으로 요약해 Job 종류 아래에 표시한다.
  단일 대상일은 `UTC 대상일 YYYY-MM-DD`, 여러 대상일은 `UTC 대상일 시작일 ~ 종료일 · N일` 형식이다.
- 실제 배치 실행 이력의 상태 배지는 고정 열에 배치해 상태 문자열 길이가 달라도 뒤의 대상일 수·시작·소요시간 열 정렬을 유지한다.
- 전체 배치 실행 이력 카드의 시작 시각은 줄바꿈 없이 한 줄로 표시한다. 실행 메타 날짜는 날짜와
  오전/오후 시각을 고정 2줄로 표시하고, 처리량은 계획·완료·실패를 연속 배치한 뒤 나머지 대표 지표를
  작은 고정 폭 항목으로 이어서 표시한다.
- 실행 상세의 생성·시작·완료·최종 갱신 시각은 날짜와 오전/오후 시각을 각각 한 줄로 표시한다.
- `DAILY_PIPELINE`, `MANUAL_DAILY_PIPELINE`은 응답의 `dailyExecution`으로 기존 UTC 대상일 상세에 연결하며, 여러 대상일은 하나의 카드 안에 날짜·상태·처리시간·시작·완료·상세 이동을 담은 압축 행으로 나열한다.
- `HISTORICAL_MONTH_RECOVERY`는 `historicalRecovery`와 월별 복구 task를 표시한다.
- 다른 Job과 미래의 `OTHER` Job은 공통 steps, metrics, parameters와 exit 결과를 표시한다.

공통 `readCount`, `writeCount`, `filterCount`, `skipCount`는 Spring Batch item 처리 카운터다. 현재 tasklet
Job의 실제 처리량이 아니므로 화면에 표시하지 않는다. 목록 `items[].metrics`와 상세 `steps[].metrics`의
run·심볼·파일·캔들·Feature 카운트를 실제 운영 처리량으로 표시한다. Job 합산값인 `execution.metrics`는
단일 step Job에서 `steps[].metrics`와 중복되므로 실행 상세에 다시 표시하지 않는다. 오류와 metrics는
HTML로 해석하지 않고 일반 텍스트로 표시한다. `metricsAvailable=false`여도 원본 `status`,
`effectiveStatus`와 실행시각은 그대로 표시하며, 빈 `metrics` 객체를 허용하고 판독 실패만으로 실행을 실패
처리하거나 숨기지 않는다.

Step 카드는 소요시간·커밋·롤백·최종 갱신·종료 결과를 한 줄에 표시한다. 내부 지표는 카드 전체 너비를
사용하며 Run, 심볼, 파일, 행/Feature/Window, Task/월 순으로 의미가 같은 지표를 행별 배치한다. 행과
Feature 지표는 한 줄에 표시하며, `totalProcessedRowCount`가 없으면 원본 캔들 행·파생봉 행·영향 Feature
행을 더해 전체 처리 행을 표시한다. 신규·기존 동일 Feature는 영향 Feature의 세부 분류이므로 다시 더하지 않는다.

### 일일 배치 실행

두 번째 탭이다. 기본 날짜는 오늘 KST이며 `오늘`, 이전/다음 날짜, 달력, `전체` 조회를 지원한다.

- `GET /executions/current`: 현재 수행 중인 실행
- `GET /executions?executedOn=&page=1&size=20`: 실제 실행 이력
- 실행 카드는 실행 ID, 단일/복수 대상일 여부, 실행 상태, 대상일 수, 시작 시각, 실행 전체 소요시간을 표시한다.
- `triggerType`으로 자동/수동 배지를 표시하고, 수동 실행이면 `manualRequestId`를 수동 요청 상세와 연결한다.
- 카드를 펼치면 계획 대상일별 상태, `REQUESTED`/`BACKLOG`, 대상일별 처리시간과 시작·완료 시각을 표시한다.
- 대상일을 선택하면 `UTC 대상일 상세` 탭으로 이동한다.

`REQUESTED`는 실행 요청의 기준일이고 `BACKLOG`는 같은 실행에서 함께 복구하도록 계획한 과거 대상일이다.
계획 대상일 목록은 실행 시작 시 저장된 스냅샷을 사용하며 run 목록에서 역산하지 않는다.

### 월별 누락복구 상세

월 선택과 복구 task UI는 `HISTORICAL_MONTH_RECOVERY` 실행 상세 및 수동 실행의 월별 요청 진행 영역에서 표시한다.

- `GET /historical-recovery/tasks?targetMonth=&status=&marketType=&query=&page=1&size=50`
- `GET /historical-recovery/tasks/{taskId}`
- `targetMonth`는 필수이며 상태·시장·심볼 검색은 서버 페이지 조회에 적용한다.
- task 상태는 `PENDING`, `SOURCE_INCOMPLETE`, `INGESTING`, `AGGREGATING`,
  `GENERATING_FEATURES`, `COMPLETED`, `FAILED`다.
- 파일 수, 원본 캔들, 파생봉, Feature, 시도 횟수, 단계별 완료 시각과 실패 내용을 표시한다.
- `steps[].metrics`는 선택 execution 당시 결과이고 `historicalRecovery`와 task API는 해당 월의 현재 상태다.

### 수동 실행: 일일 배치

네 번째 탭에서 일일 또는 월별 실행을 선택하고 공통 요청 이력을 확인한다. 다음 조건은 기본 선택인 일일 배치에 적용한다.

- `POST /manual-requests`: 수동 실행 요청
- `GET /manual-requests?page=1&size=10`: 일일·월별 공통 요청 이력
- `GET /manual-requests/{requestId}`: 요청 상세
- 요청 상세는 선택한 요청 카드 바로 아래에 펼치며, 페이지를 이동하면 기존 선택 상세를 닫는다.
- 기본값은 시장 `SPOT`, `USD_M_FUTURES` 전체와 기준봉 `5m`, `1h`, `1d` 전체다.
- 대상일은 오늘 UTC보다 이전이어야 한다. 기본 심볼 모드는 `ALL`이며, `EXPLICIT`으로 전환하면 쉼표·공백·줄바꿈으로 심볼을 하나 이상 입력한다.
- `ALL` 모드는 선택 시장의 USDT 카탈로그 전체를 대상으로 하며 `symbols: []`를 전송한다. 심볼 입력을 비활성화하고 대규모 실행 경고를 표시한다.
- `ALL`에는 현재 비거래 심볼도 포함된다. 해당 날짜 ZIP이 없는 심볼은 상세 상태에 남고 준비된 심볼은 계속 처리된다.
- `5m`은 `5m, 15m, 30m`, `1h`는 `1h, 2h, 4h, 6h, 8h, 12h`, `1d`는 `1d, 3d, 1w`를 생성한다.
- 실행 전에 대상일, 시장, 정규화된 심볼, 생성될 전체 봉을 확인 영역에 표시한다.
- 실행 사유는 선택값이며 최대 500자다. quote asset은 백엔드가 `USDT`로 고정하므로 전송하지 않는다.
- 요청 중에는 버튼을 비활성화해 중복 요청을 막고, 성공하면 반환된 request ID의 상세를 조회한다.
- 지원 상태는 `QUEUED`, `LAUNCH_REQUESTED`, `LAUNCH_FAILED`, `WAITING_FOR_LOCK`, `RUNNING`, `COMPLETED`,
  `COMPLETED_WITH_WARNINGS`, `FAILED`다.
- 요청 이력과 상세에는 `symbolSelectionMode`를 개별 심볼/전체 심볼 배지로 구분한다.
- `WAITING_FOR_LOCK`은 다른 자동 또는 수동 배치가 실행 중인 정상 대기 상태다.
- 자동 polling 없이 화면 진입, 필터·페이지 변경, 명시적 새로고침 때만 조회한다.

### 월별 누락분 복구 실행

`수동 실행` 탭에서 `월별 누락분 복구`를 선택한다. 별도 경로나 권한을 추가하지 않고 기존 ADMIN 접근 제어를 사용한다.

- `POST /historical-recovery/manual-requests`로 `targetMonth`, `marketTypes`, `symbolSelectionMode`, `symbols`, `reason`만 전송한다.
- 대상 월 기본값은 이전 UTC 월이다. 현재 UTC 월 이후, 잘못된 월, 미선택 시장, 빈 개별 심볼, `symbols: ["ALL"]`, 500자 초과 사유를 차단한다.
- 월별 기본 심볼 모드는 `EXPLICIT`이며 `ALL` 선택 시 과거 카탈로그 전체 범위 경고를 표시하고 `symbols: []`를 전송한다. 일일 실행 기본값은 기존 `ALL`을 유지한다.
- 기준봉·생성봉·USDT·처리 단계는 서버 정책에 고정되며 월별 폼에는 기준봉 선택을 노출하지 않는다. 실행 전 대상 월·시장·정규화된 심볼·생성봉을 미리 보여준다.
- 공통 이력과 상세에서 `DAILY`/`MONTHLY`, `targetDay`/`targetMonth`를 구분한다. 월별 `targetDay: null` 및 기존 일일 응답과 호환된다.
- 202는 요청 저장 결과다. `LAUNCH_FAILED`도 저장된 요청 상세의 오류로 표시한다. `QUEUED`는 실행기 비활성으로 저장만 된 상태이며 자동 실행 대기로 안내하지 않는다.
- POST 중 중복 제출과 실행 종류 변경을 차단한다. 네트워크·시간 초과·서버 오류로 결과가 불확실하면 공통 이력을 갱신하고 재제출 전 확인을 안내한다. 자동 POST 재시도는 없다.
- 월별 요청 선택 후 `연결된 실행 및 복구 상태 조회`를 누르면 월별 Job 이력을 100개씩 서버 페이지 조회하여 문자열 `parameters.manualRequestId`가 일치하는 가장 최근 실행의 상세를 표시한다. 요청 ID 서버 필터는 지원되지 않아 과거 요청은 여러 페이지 조회가 필요할 수 있다.
- 실행이 아직 없거나 실행 조회가 실패해도 해당 월의 현재 task 조회를 제공한다. `FAILED`, `SOURCE_INCOMPLETE`, 시장·심볼 필터와 단계별 실패 상세를 재사용한다.
- 실행 당시 결과는 `steps[].metrics`, 복구 집계는 **대상 월 전체의 현재 상태**다. 선택 요청 심볼만의 집계로 표시하지 않는다.
- 자동 polling은 없다. 상단 새로고침 및 진행 영역의 새로고침으로 상태를 갱신한다. 완료 단계 보존 및 동일 범위 재요청 시 재개 안내를 제공한다.
- 한국어 전용 메시지는 `src/modules/admin/messages/adminMonthly.ts`에 정의한다.

기준 계약: `backend/weasel/DOCS/ko/batch/monthly-recovery-frontend-integration_ko.md`.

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
파일 확인·적재 상태, 실패 단계와 오류 메시지를 표시한다. `GENERATING_FEATURES`는
`벡터 생성·저장`으로 표시하고 기존 단계 전체 시간과 함께 timeline의
`featurePreparationDurationMs`(준비: 조회·계산), `featureQueueDurationMs`(저장 대기),
`featureWriteDurationMs`(저장·커밋)를 표시한다. 세 필드의 null 또는 누락은 측정값 없음으로,
0은 유효한 측정값으로 취급한다. 저장·커밋 시간은 묶음 트랜잭션이 공유하는 시간이므로
여러 종목의 값을 합산하지 않는다.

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

| 영역 | 항상 조회 | 전체 배치 탭 | 일일 실행 탭 | UTC 대상일 탭 | 수동 실행 탭 |
| --- | --- | --- | --- | --- | --- |
| 현재 심볼 상태 | O | - | - | - | - |
| 전체 Job 현재 실행·이력·상세 | - | O | - | - | - |
| 월별 복구 task | - | 선택한 Job이 월 복구일 때 | - | - | 월별 요청 진행 조회 시 |
| 일일 현재 실행 | - | - | O | O | O |
| 일일 실행 이력 | - | - | O | - | - |
| run·심볼 작업·대상일 이벤트 | - | - | - | O | - |
| 수동 요청 이력·선택 상세 | - | - | - | - | O |

- 필터 변경과 페이지 이동은 해당 목록만 다시 조회한다.
- 상단 새로고침은 공통 영역과 현재 활성 탭을 갱신한다.
- 각 비동기 영역은 `loading`, `error`, `empty`, `success` 상태를 독립적으로 가진다.
- 실패한 영역은 그 영역의 재시도 버튼으로 다시 조회한다.
- 요청 제한 시간은 15초이며, 컴포넌트 해제나 필터 변경 시 이전 요청을 취소한다.
- 401은 세션 만료 흐름으로 전달한다. 대시보드 컨트롤러가 받은 403은 접근 불가 화면으로 표시하고, 월별 요청 진행 영역의 실행·task 조회 403은 해당 영역의 권한 오류로 표시한다.
- 백엔드 오류 메시지는 HTML로 해석하지 않고 일반 텍스트로 렌더링한다.

## 프론트 모듈 경계

- `src/modules/admin/pages/AdminBinanceBatchPage.tsx`: 페이지 조합, 포매터, 접근 제어 화면
- `src/modules/admin/batch/api/adminBatch.ts`: 외부 import를 유지하는 API 클라이언트와 배럴
- `src/modules/admin/batch/api/adminBatchTypes.ts`: 실행, 대상일 run, 심볼 run, 생명주기 계약 타입
- `src/modules/admin/batch/api/adminBatchParsers.ts`: 백엔드 응답의 런타임 검증과 변환
- `src/modules/admin/batch/api/adminBatchJobTypes.ts`: 모든 Job과 월별 복구 계약 타입
- `src/modules/admin/batch/api/adminBatchJobParsers.ts`: 공통 Job·step·복구 응답 런타임 검증
- `src/modules/admin/batch/api/adminBatchResponseReaders.ts`: 배치 응답 파서가 공유하는 원시 타입·페이지 검증기
- `src/modules/admin/batch/model/useAdminBatchJobExecutions.ts`: 공통 현재 실행, 이력과 선택 상세
- `src/modules/admin/batch/model/useAdminHistoricalRecoveryTasks.ts`: 월별 복구 task 필터, 목록과 선택 상세
- `src/modules/admin/batch/model/useAdminBatchExecutions.ts`: 현재 실행과 실제 실행 이력
- `src/modules/admin/batch/model/useAdminBatchRuns.ts`: 대상일 run 목록과 선택 상세
- `src/modules/admin/batch/model/useAdminBatchSymbolRuns.ts`: 선택 run의 심볼 목록과 심볼 상세
- `src/modules/admin/batch/model/useAdminLifecycleEvents.ts`: 대상일별 또는 전체 심볼 변경 이벤트
- `src/modules/admin/batch/model/useAdminBatchTargetDay.ts`: run·심볼·변경 이벤트 컨트롤러를 충돌 없이 묶는 대상일 조합
- `src/modules/admin/batch/model/useAdminBatchManualRequests.ts`: 일일·월별 수동 요청 생성, 공통 이력과 선택 상세
- `src/modules/admin/batch/model/useAdminMonthlyRequestExecution.ts`: 요청 ID로 월별 실행 이력을 찾아 최신 실행 상세 조회
- `src/modules/admin/batch/components/AdminBatchMonthlyRequestProgress.tsx`: 연결된 실행과 월 전체 복구 task 조회 조합
- `src/modules/admin/batch/model/adminBatchManual.ts`: 입력 정규화, 생성 봉 계산과 검증
- `src/modules/admin/batch/model/useAdminSymbolLifecycle.ts`: 최신 심볼 상태
- `src/modules/admin/batch/model/useAdminBatchDashboard.ts`: 도메인별 컨트롤러 네임스페이스와 공통 새로고침 조합
- `src/modules/admin/batch/components/AdminBatchJobExecutionView.tsx`: 현재 Job과 실행 이력 조합
- `src/modules/admin/batch/components/AdminBatchJobExecutionDetail.tsx`: 공통 step 및 일일 Job 상세
- `src/modules/admin/batch/components/AdminBatchHistoricalRecovery.tsx`: 월별 복구 요약, 필터, task 상세
- `src/modules/admin/batch/components/AdminBatchJobMetrics.tsx`: Job 상세의 공통 지표 표현
- `src/modules/admin/batch/components`: 나머지 영역별 표시 컴포넌트
- `src/modules/admin/batch/components/AdminBatchDashboard.module.css`: 페이지 셸, 공통 패널, 대상일 작업 스타일
- `src/modules/admin/batch/components/*.module.css`: 실행, 내비게이션, 현재 심볼 등 컴포넌트 전용 스타일
- `src/modules/admin/messages/adminBatch.ts`, `src/modules/admin/messages/adminMonthly.ts`: 한국어 전용 배치 운영 및 월별 요청 문구

페이지 컴포넌트에서 직접 API를 호출하거나, 실제 실행과 대상일 run의 상태를 하나의 서버 상태로
합치지 않는다.

## 백엔드 계약 전제와 주의사항

- 과거 데이터는 새 필드가 도입되기 전에 생성되었을 수 있으므로 시간과 진행 필드가 `null`일 수 있다.
- 프론트는 새 계약만 사용하며 폐기된 `observedOn` 기반 심볼 조회를 지원하지 않는다.
- 백엔드 목록 `size` 최대값은 100이다. 현재 심볼 상태는 한 페이지에 98개를 요청한다.
- 실행 상태, 실행 단계, 실행 대상일 상태, 날짜 run 상태, 심볼 run 상태는 서로 다른 타입으로 검증한다.
- 실제 실행의 `triggerType`은 `AUTOMATIC` 또는 `MANUAL`이며 수동 실행만 `manualRequestId`를 가진다.
- 공통 Job의 원본 `status`와 운영 판정 `effectiveStatus`는 분리하며 경고 판정은 서버 필터로 보내지 않는다.
- 공통 Job과 step의 메트릭 판독 상태는 `metricsAvailable`과 `metricsErrorCode`로 판단하고 실행 상태와 분리한다.
- `historicalRecovery.scope=CURRENT_TARGET_MONTH_STATE`는 실행 당시 snapshot이 아니라 현재 월 상태다.
- 실행 단계는 `PREPARING`, `PROCESSING_TARGET`, `COORDINATING`, `FINALIZING`만 허용한다.
- 실행 대상일 상태는 run 상태 외에 `PLANNED`, `PROCESSING_TARGET`을 허용한다.
- `INGESTING`은 날짜 run과 심볼 run 상태로만 사용하며 실행 단계로 해석하지 않는다.
- 날짜 run의 `targetDurationMs`와 이벤트 API의 선택적 `targetDay`는 백엔드 기준 계약에 반영되어 있다.
- `featureRowCount`는 응답 검증과 타입에는 포함하지만 화면에는 별도 합계로 표시하지 않는다.

백엔드의 기준 문서는 `backend/weasel/DOCS/ko/batch/common-binance-batch-admin_ko.md`와
`backend/weasel/DOCS/ko/batch/daily-binance-batch-admin_ko.md`,
`backend/weasel/DOCS/ko/batch/monthly-recovery-frontend-integration_ko.md`다. API 변경 시 관련 백엔드 계약 문서와 이 문서를 함께 확인한다.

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

1. `/admin`에서 Binance 배치 운영 화면으로 이동한다.
2. 전체 배치 현재 실행 배열과 수행일·Job 이름·상태 필터가 동작한다.
3. 공통 실행 상세가 일일, 월 복구, 기타 Job 유형에 맞게 분기된다.
4. 월 복구의 실행 당시 step 지표와 현재 task 상태가 구분된다.
5. 일일 실행 날짜와 전체 조회를 반복해서 전환해도 목록이 사라지지 않는다.
6. 복수 대상일 실행을 펼쳤을 때 각 대상일의 시간과 실행 전체 시간이 구분된다.
7. 대상일 상세에서 `미완료` 필터와 심볼 상세 행 펼치기가 동작한다.
8. 날짜별 심볼 변경과 최신 심볼 상태가 서로 다른 영역과 기준으로 표시된다.
9. 각 영역의 로딩, 빈 결과, 오류, 재시도 상태를 확인한다.
10. 수동 실행 기본 선택값, 생성 봉 미리보기, 중복 클릭 방지와 요청 이력 상세 연결을 확인한다.
11. 월별 입력, 일일/월별 혼합 이력, 접수·대기·실패·경고 완료 안내와 요청→실행→실패 task 연결을 확인한다.
12. 실제 배치 실행 검증은 API와 배치 이미지가 월별 계약으로 배포된 환경에서 별도로 수행한다. 로컬 브라우저 검증은 모의 응답으로 수행할 수 있다.

## 관리자 언어 정책

기존 및 향후 관리자 화면은 [관리자 화면 언어 정책](admin-ui-policy_ko.md)에 따라 한국어 전용이다. 영어 번역과 다국어 설계는 필요하지 않으며 숫자·날짜·소요시간도 한국어 형식으로 표시한다.
