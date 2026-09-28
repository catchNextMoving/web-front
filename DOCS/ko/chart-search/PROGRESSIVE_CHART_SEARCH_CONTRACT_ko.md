# PROGRESSIVE_CHART_SEARCH_CONTRACT

이 문서는 차트 이미지 검색 작업을 점진적으로 표시하기 위한 프론트엔드, 메인 서버(Spring), 검색/분석 서버(Python 또는 검색 엔진)의 권장 계약을 정리한다.

이 문서는 구현 기준안이다. 메인 서버와 검색 엔진 서버 구현자는 이 문서를 일방적으로 따르기보다, 장애 복구, 저장소 모델, 큐 구조, 운영 비용, 확장성을 기준으로 더 나은 구조가 있으면 비판적으로 검토하고 대안을 제시해야 한다. 단, 프론트엔드와의 외부 계약은 가능한 한 단순하게 유지한다.

## 목표

- 사용자는 프론트에서 검색 요청을 한 번만 보낸다.
- 입력 패턴 분석이 먼저 끝나면 결과 검색 완료 전에도 워크스페이스에 표시한다.
- 최종 유사 구간 결과가 도착하면 같은 ASSISTANT 메시지 안에 결과를 추가 표시한다.
- SSE가 끊기거나 새로고침되어도 polling으로 같은 상태를 복구할 수 있다.
- Binance crypto에 갇히지 않고 주식, ETF, 지수, 외환 등 다른 자산군을 표현할 수 있는 필드를 사용한다.

## 권장 책임 분리

### Frontend

- `POST /api/v1/chat/threads` 또는 `POST /api/v1/chat/threads/{threadId}/messages`로 이미지와 요청을 한 번만 전송한다.
- 선택된 thread에 대해 `GET /api/v1/chart-search/stream?threadId={threadId}`를 SSE로 구독한다.
- `chart-search` 이벤트의 `assistantMessageId`로 기존 ASSISTANT 메시지의 `contentJson`을 교체한다.
- `RUNNING` 상태라도 `inputPattern`이 있으면 입력 패턴 카드를 먼저 표시한다.
- `SUCCEEDED` 상태에서 `resultSet`이 있으면 입력 패턴 카드와 유사 구간 결과를 함께 표시한다.
- SSE 실패 시 `GET /api/v1/chart-search/requests/{requestId}` polling fallback으로 동일 스냅샷을 조회한다.

#### ADMIN 검색 엔진 버전 선택

- `/api/v1/auth/me`의 `role`이 `admin`인 사용자에게만 검색 엔진 버전 선택 UI를 노출한다. 역할 비교는 대소문자 차이를 허용하되, 일반 사용자에게는 UI를 노출하지 않는다.
- ADMIN은 검색 전에 `GET /api/v1/chart-search/engine-versions`를 호출한다. 응답은 `defaultVersion`과 `versions: [{ version, displayName, selectable }]`를 제공하며, 프론트는 엔진 ID를 하드코딩하지 않고 서버 catalog를 렌더링한다.
- 서버가 반환한 기본 버전을 우선 선택한다. 기본 버전이 선택 불가이면 첫 번째 선택 가능한 버전을 사용하며, 선택 가능한 버전이 없거나 조회가 실패하면 검색 전송을 막고 재조회 동작을 제공한다.
- 어떤 엔진이든 `selectable=false`이면 비활성 선택지와 한·영 안내로 표시한다.
- ADMIN 검색 요청에만 `contentJson.searchPreferences.searchEngineVersion`을 포함한다. 일반 사용자의 요청에는 이 필드를 기본값까지 포함해 절대로 보내지 않는다.
- `CHAT_SEARCH_ENGINE_VERSION_FORBIDDEN`, `CHAT_SEARCH_ENGINE_VERSION_UNAVAILABLE`은 백엔드 문장을 표시하지 않고 안정된 오류 코드를 한·영 문구로 변환한다. 실패한 요청은 자동 재전송하지 않으며 작성 중인 prompt와 첨부 이미지를 보존한다.

### Main Server

- 인증, 토큰/과금, chat thread/message 저장, chart search request 상태 저장을 담당한다.
- 프론트 요청을 받으면 USER 메시지와 ASSISTANT RUNNING 메시지를 먼저 저장하고 빠르게 응답한다.
- 검색/분석 서버 호출 또는 큐 발행을 오케스트레이션한다.
- 입력 패턴이 준비되면 DB에 저장하고 SSE 스냅샷을 발행한다.
- 검색 결과가 준비되면 DB에 저장하고 SSE 스냅샷을 발행한다.
- polling endpoint가 SSE와 같은 `assistantContentJson` 스냅샷을 반환하도록 유지한다.

### Search / Analysis Server

- 차트 이미지 분석, 입력 패턴 추출, 유사 구간 검색 계산을 담당한다.
- 사용자 인증, 토큰 차감, chat message 저장, SSE 직접 발행은 담당하지 않는다.
- 가능한 응답은 시장 중립 필드(`assetClass`, `market`, `symbol`, `exchange`, `timeframe`, `dataProvider`, `instrumentType`)로 표현한다.

## 권장 처리 흐름

```text
Frontend
  -> Main Server: 이미지 + 요청 업로드

Main Server
  -> DB: USER 메시지 저장
  -> DB: ASSISTANT RUNNING 메시지 저장
  -> DB: chartSearchRequest RUNNING 저장
  -> Frontend: 빠른 응답

Frontend
  -> Main Server: thread SSE 구독

Main Server
  -> Search/Analysis Server: 이미지 분석 요청

Search/Analysis Server
  -> Main Server: inputPattern 반환

Main Server
  -> DB: inputPattern 저장
  -> SSE: RUNNING + stage=INPUT_PATTERN_READY + inputPattern

Main Server
  -> Search/Analysis Server: 유사 구간 검색 요청

Search/Analysis Server
  -> Main Server: resultSet 반환

Main Server
  -> DB: resultSet 저장
  -> SSE: SUCCEEDED + stage=COMPLETED + inputPattern + resultSet
```

작업 시간이 짧은 초기 단계에서는 메인 서버가 검색/분석 서버를 순차 HTTP 호출해도 된다. 작업 시간이 길어지거나 동시성이 커지면 큐/워커 기반으로 바꾸는 것을 권장한다.

## 큐 또는 콜백을 도입할 때

검색/분석 서버가 오래 걸리는 작업을 비동기로 처리한다면 다음 중 하나를 선택한다.

- Queue 권장: `chart_search_requested`, `input_pattern_ready`, `chart_search_completed`, `chart_search_failed` 같은 이벤트를 사용한다.
- Internal callback 가능: 검색/분석 서버가 메인 서버의 내부 endpoint로 단계별 결과를 callback한다.

두 방식 모두 프론트 계약은 바꾸지 않는다. 프론트는 계속 단일 업로드 요청과 thread SSE만 사용한다.

## SSE 이벤트 원칙

SSE payload는 delta가 아니라 현재 상태 전체 스냅샷이어야 한다. 이벤트 하나를 놓쳐도 다음 이벤트나 polling 응답만으로 화면을 복구할 수 있어야 한다.

운영과 로컬의 다른 origin 연결 모두 세션 쿠키가 필요하므로 fetch SSE 연결은
`credentials: 'include'`로 생성한다. 연결 직후 이벤트 순서는 `connected`, `snapshot`이며,
`snapshot`에는 선택한 thread의 최신 DB 상태가 최대 50개 포함된다. 프론트는 snapshot의
각 request를 `requestId` 기준으로 전체 교체하고, 실시간 이벤트만 같은 request의 이전 상태와
부분 병합한다. 이후 `assistantMessageId`로 ASSISTANT 메시지를 갱신한다.

배포 종료의 `server-restarting` 이벤트나 일시적 읽기 오류에서는 연결 수명주기를 종료하지
않는다. 서버 `retry` 또는 HTTP `Retry-After` 뒤 마지막 이벤트 ID를 `Last-Event-ID`로 전달해
재연결하고, 재연결 후 snapshot을 최종 DB 상태로 반영한다. 최초 연결의 JSON 오류를 읽어
`429 ACCOUNT_SSE_CONNECTION_LIMIT_EXCEEDED`와 Redis 관련 `503`을 서로 다른 안내로 표시한다.
연결 오류 동안에는 PENDING/RUNNING 요청의 polling fallback을 사용하며 정상 snapshot을 받으면
fallback을 해제한다. 명시적인 close는 컴포넌트 unmount, thread 변경, 또는 백엔드 로그아웃
요청 직전에 수행한다.

검색 접수 API가 `429 ACCOUNT_SEARCH_RATE_LIMIT_EXCEEDED`와
`details.retryAfterSeconds`를 반환하면 프론트는 입력 문구와 이미지를 유지한다. 남은 시간을
초 단위로 표시하고 만료 전에는 버튼과 submit handler 모두에서 재전송을 막으며, 자동으로
검색을 다시 제출하지 않는다.

이벤트 이름:

```text
chart-search
```

공통 wrapper:

```json
{
  "threadId": 10,
  "assistantMessageId": 55,
  "requestId": 123,
  "status": "RUNNING",
  "assistantContentJson": {}
}
```

`assistantContentJson`은 ASSISTANT 메시지의 `contentJson`으로 그대로 저장하고 렌더링할 수 있는 구조여야 한다.

## 권장 상태와 stage

`status`는 coarse 상태이며, `stage`는 진행 단계를 표현한다.

- `PENDING`: 요청 접수 후 작업 시작 대기 중
- `RUNNING`: 작업 진행 중
- `NEEDS_INPUT`: 사용자 입력 보완 필요
- `NOT_FOUND`: 검색 결과 없음
- `FAILED`: 작업 실패
- `CANCELLED`: 작업 취소
- `SUCCEEDED`: 작업 완료

권장 `stage`:

- `REQUEST_ACCEPTED`: 요청 생성
- `ANALYZING_IMAGE`: 이미지 분석 중
- `INPUT_PATTERN_READY`: 입력 패턴 준비 완료
- `SEARCHING`: 유사 구간 검색 중
- `COMPLETED`: 완료
- `FAILED`: 실패

프론트는 알 수 없는 `stage`를 무시하고 `status`와 존재하는 데이터(`inputPattern`, `resultSet`)를 기준으로 화면을 그린다.

## RUNNING: 요청 접수 직후

```json
{
  "status": "RUNNING",
  "stage": "ANALYZING_IMAGE",
  "requestId": 123,
  "message": "이미지에서 차트 패턴을 분석 중입니다."
}
```

프론트 표시:

- 분석 응답 카드에 로딩 상태 표시

## RUNNING: 입력 패턴 준비 완료

```json
{
  "status": "RUNNING",
  "stage": "INPUT_PATTERN_READY",
  "requestId": 123,
  "message": "입력 패턴 분석을 마치고 유사 구간을 검색 중입니다.",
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

프론트 표시:

- 입력 패턴 카드 표시
- 카드 제목 영역에 추출 방식 표시
- 유사 구간 검색 중 상태 표시
- 내부 정규화 방식은 표시하지 않는다.

`inputPattern.extractionMethod`는 검색에 사용한 입력 패턴의 생성 근거를 나타내는 프론트 표시용 필드다.

| 값 | 프론트 표시 문구 |
| --- | --- |
| `database` | DB 원본 데이터 기반 |
| `database_with_image_tail` | DB 데이터 + 이미지 보강 |
| `image_fallback` | 이미지 인식 기반 |

- 프론트는 검색엔진 API를 직접 호출하지 않고 ASSISTANT 메시지 `contentJson.inputPattern.extractionMethod`, SSE의 `assistantContentJson.inputPattern.extractionMethod`, 검색 상태 조회 응답의 동일 경로를 사용한다.
- 과거 저장 결과에는 필드가 없거나 `null`일 수 있으므로 이 경우 추출 방식 배지를 표시하지 않는다.
- `NEEDS_INPUT`, 추출 실패 등으로 `inputPattern` 자체가 없으면 입력 패턴 카드를 표시하지 않는다.
- 내부 검색용 `searchContext.querySource`는 프론트 표시 근거로 사용하지 않는다.

## SUCCEEDED: 검색 완료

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

프론트 표시:

- 입력 패턴 카드 표시
- 유사 구간 결과 카드 표시

## resultSet 결과 계약

각 결과는 최소한 `/charts`로 이동할 수 있는 `chartTarget`을 포함해야 한다.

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

## 저장과 복구

메인 서버는 최소한 다음 정보를 저장해야 한다.

- `chartSearchRequest.id`
- `threadId`
- `assistantMessageId`
- `status`
- `stage`
- `inputPattern`
- `resultSet`
- `errorCode`
- `createdAt`, `updatedAt`, `completedAt`

SSE 이벤트 발행 전에 DB를 먼저 갱신한다. 그래야 SSE 수신 실패 또는 새로고침 후에도 message 조회와 polling endpoint가 같은 상태를 복구할 수 있다.

## 멱등성과 순서

- 같은 `requestId`의 stage update는 멱등적이어야 한다.
- 뒤늦게 도착한 낮은 단계 이벤트가 높은 단계 상태를 덮어쓰면 안 된다.
- `SUCCEEDED`, `FAILED`, `CANCELLED`, `NEEDS_INPUT` 이후에는 같은 request를 terminal 상태로 보고 지연 도착한 PENDING/RUNNING update를 무시한다.
- callback 또는 queue consumer는 중복 메시지를 받을 수 있다고 가정한다.

## 추가 정보 요청

일반 메타데이터 보완 응답은 모든 전송·저장 경로에서 다음 구조를 사용한다.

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

- 허용되는 `missingFields`는 `symbol`, `timeframe`, `asset_class`, `instrument_type`, `product_form`, `image`다. 프론트는 각각 종목(심볼), 봉 단위, 자산군, 상품 유형, 현물/파생상품 구분, 차트 이미지의 한·영 문구로 표시한다.
- SSE `assistantContentJson`, polling·재접속 snapshot의 `assistantContentJson`, 대화 이력 `contentJson`은 같은 구조를 사용하며 공통 렌더링 경로로 합쳐진다.
- `message`, `errorMessage`, `warnings[].message`는 사용자 문구로 사용하지 않는다. 과거 이력에 영문 서버 문구만 있고 `missingFields`가 없어도 현재 언어의 일반 보완 안내를 표시한다.
- 혼합 배포와 과거 이력을 위해 프론트 입력 경계는 `interval -> timeframe`, `assetClass -> asset_class`, `instrumentType -> instrument_type`, `productForm -> product_form`, `date_range`/`dateRange -> image`를 정규화한다.
- 알 수 없는 필드는 원문을 노출하지 않고 필드 목록을 생략한 일반 보완 안내로 대체한다. 사용자 문구를 파싱해 상태나 필드를 추론하지 않는다.

## 차트 이미지 재첨부

- SSE·상태 조회의 `assistantContentJson`, 대화 이력의 `contentJson`에서 `status=NEEDS_INPUT`, `errorCode=IMAGE_REPLACEMENT_REQUIRED`, `warnings=[{"code":"image_replacement_required"}]`를 확인한다. `message`는 null이고 `missingFields=["image"]`이며 `inputPattern`, `resultSet`은 null이다.
- `stage=ANALYZING_IMAGE`여도 해당 요청은 종료 상태다. 로딩과 요청별 폴링을 종료하며 같은 이미지로 자동 재시도하지 않는다. 대화 단위 SSE 연결은 다음 검색을 위해 유지한다.
- 한국어는 `차트정보를 인식할 수 없습니다. 다른 이미지를 첨부해 주세요.`, 영어는 `We couldn't recognize chart information. Please attach another image.`를 i18n 키로 표시한다. 서버 문구나 원시 `missingFields`를 그대로 노출하지 않는다.
- 실시간·폴링·재접속 스냅샷의 `userMessageId`로 해당 USER 메시지의 IMAGE 첨부를 제거한다. 열려 있는 확대 미리보기도 닫는다. 업로드용 로컬 미리보기는 기존 전송 성공 흐름에서 해제한다. 다른 메시지의 이미지와 새로 선택한 이미지는 유지한다.
- 서버가 파일을 삭제하고 첨부 조회에 404를 반환하며, 새로고침 후 이력의 `attachments`에서도 제외한다. 알려진 이미지 거절 상태는 늦은 이력 응답에도 적용해 이미지나 검색 대기가 복원되지 않게 한다.
- 새 이미지는 기존 메시지 업로드 흐름으로 전송해 새 검색을 시작한다. 일반 `SEARCH_NEEDS_INPUT`과 `FAILED`의 안내 및 첨부 보존 동작은 유지한다.

## 실패 처리

입력 패턴까지 준비된 뒤 검색이 실패할 수 있다. 이때는 `FAILED`의 `assistantContentJson`에도 가능하면 `inputPattern`을 포함한다.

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

`FAILED`에서 지원하는 `errorCode`는 다음과 같다.

- `SEARCH_CAPACITY_EXCEEDED`
- `SEARCH_ENGINE_UNAVAILABLE`
- `SEARCH_ENGINE_TIMEOUT`
- `IMAGE_ANALYSIS_FAILED`
- `PATTERN_EXTRACTION_FAILED`
- `INVALID_REQUEST`
- `UNKNOWN_SEARCH_ERROR`

`errorMessage`는 `assistantContentJson`에 포함하지 않는다. 프론트는 입력 패턴 카드를 유지하고
`errorCode`를 현재 언어의 i18n 문구로 변환한다. 코드가 없거나 알 수 없는 값이면
`UNKNOWN_SEARCH_ERROR` 문구를 사용하며, 백엔드의 `message`는 실패 안내 문구로 표시하지 않는다.

`SEARCH_CAPACITY_EXCEEDED`는 검색 실행기 worker와 대기열이 모두 찬 경우다. 요청은 이미 생성된
뒤 `FAILED`로 종결되므로 SSE `chart-search`, polling 응답, 재연결 snapshot의
`assistantContentJson.errorCode` 어느 경로로 도착해도 "현재 검색 요청이 많습니다. 잠시 후 다시
시도해 주세요."를 표시한다. 백엔드 진단 `message`/`errorMessage`는 노출하지 않고, 작성 중인
프롬프트와 새로 선택한 이미지를 유지하며 검색을 자동 재제출하거나 즉시 재시도하지 않는다.

## 필드 이름 정책

권장 필드는 다음과 같다.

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

프론트는 과도기 호환을 위해 `extractedPattern`, `patternSummary`, `queryPattern`, `confidence`, `imageConfidence`, `values`, `series` 등 일부 대체 필드도 읽을 수 있다. 서버는 새 구현에서 권장 필드를 우선 사용한다.

## 프론트 현재 반영 상태

- `RUNNING` 중 `inputPattern`이 있으면 입력 패턴 카드를 먼저 렌더링한다.
- `FAILED`, `NOT_FOUND`에도 `inputPattern`이 있으면 카드를 유지한다.
- `FAILED`는 `assistantContentJson.errorCode`를 한·영 i18n 문구로 변환하고 백엔드 문장을 직접 노출하지 않는다.
- `SEARCH_CAPACITY_EXCEEDED`는 live SSE, polling, 재연결 snapshot에서 동일한 혼잡 안내를 표시하고 자동 재제출하지 않는다.
- `SUCCEEDED`에는 `inputPattern`과 `resultSet`을 함께 렌더링한다.
- 알려진 `inputPattern.extractionMethod`가 있으면 입력 패턴 카드 제목에 추출 방식 배지를 표시한다.
- `extractionMethod`가 없거나 `null`이거나 알 수 없는 값이면 배지를 생략한다.
- SSE 실패 시 기존 polling fallback을 유지한다.
