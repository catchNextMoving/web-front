# MARKET_DATA_BACKEND_INTEGRATION

이 문서는 백엔드 `weasel`의 market data API와 프론트엔드 `/charts` 화면의 연동 계약, 현재 구현 상태, 남은 작업을 정리한다.

## 현재 프론트 연동 상태

프론트엔드는 mock 데이터를 제거하고 실제 백엔드 market data API를 호출한다.

관련 파일:

- `src/modules/market/api/marketData.ts`
- `src/modules/market/pages/MarketChartPage.tsx`
- `src/modules/market/components/MarketCandlestickChart.tsx`
- `src/modules/market/messages.ts`

현재 동작:

1. `/charts` 진입 시 `GET /api/v1/market/catalog`를 호출한다.
2. 백엔드 catalog 응답으로 자산군, 거래소, 상품 유형, 심볼, 지원 타임프레임 선택지를 구성한다.
3. 일반 차트 진입은 선택한 `listingId`, `timeframe`, 조회 개수로 `GET /api/v1/market/candles/latest`를 호출한다.
4. 검색 결과에서 유효한 `startTime`, `endTime`을 전달한 경우에만 `GET /api/v1/market/candles`로 해당 정확한 OHLCV 구간을 조회한다.
5. Lightweight Charts로 캔들과 선택한 오버레이·하단 패널 지표를 표시한다.
6. 차트를 과거 또는 미래 방향으로 이동했을 때 현재 로컬 데이터가 부족하면 추가 candle range를 요청해 병합한다.
7. 추가 range 요청 실패 시 기존 차트를 유지하고 비차단 안내와 재시도를 제공한다.
8. 응답 캔들이 비어 있으면 차트 영역에 "데이터가 없습니다" 상태를 표시한다.

환경 변수:

```text
VITE_API_BASE_URL=http://localhost:8080
```

`src/modules/market/api/marketData.ts`에는 더 이상 `localhost:8080` 하드코딩 fallback을 두지 않는다. 로컬 개발에서는 `.env.local`에 `VITE_API_BASE_URL`을 설정해야 한다.

## API 1. Market Catalog

```text
GET /api/v1/market/catalog
```

프론트는 이 응답만 보고 선택지를 구성한다. 자산군, 거래소, 상품 유형, 심볼 목록은 프론트에 하드코딩하지 않는다.

응답 타입:

```ts
type MarketCatalog = {
  assetClasses: Array<{
    id: 'crypto' | 'equity' | 'etf' | 'forex' | 'index'
    label: string
  }>
  exchanges: Array<{
    id: string
    label: string
    assetClasses: string[]
  }>
  instrumentTypes: Array<{
    id: 'coinm_perpetual' | 'common_stock' | 'perpetual' | 'spot'
    label: string
    assetClass: string
    exchange: string
    market: string
  }>
  defaultListingId: string | null
  symbols: MarketListing[]
}
```

`symbols[].id`는 캔들 조회에 사용하는 안정적인 listing id다.

`defaultListingId`가 `symbols[].id`와 일치하면 일반 진입의 기본 listing으로 사용한다. 선택 우선순위는 URL `listingId`, 서버 `defaultListingId`, catalog 첫 심볼 순서다.

예시:

```text
binance-spot-btcusdt
binance-perp-btcusdt
binance-coinm-perp-btcusd
```

`symbols[].supportedTimeframes`는 해당 listing에서 실제 조회 가능한 타임프레임만 포함해야 한다. 프론트는 이 값에 있는 버튼만 렌더링한다.

`symbols[].tradingSupported`는 현재 거래 지원 여부이며, `symbols[].status`는 `TRADING`, `BREAK`, `HALT`, `DELISTED`, `UNKNOWN` 중 하나다. 거래 미지원 또는 상장폐지 listing도 과거 차트 조회를 위해 catalog에서 제거하지 않으며, 프론트는 목록과 가격 요약 영역에 경고 상태를 표시하되 선택과 조회를 막지 않는다.

현재 프론트 타임프레임 그룹:

```text
m: 5m, 15m, 30m
h: 1h, 2h, 4h, 6h, 8h, 12h
d: 1d, 3d
w: 1w
M: 1M (월봉)
y: 1y (년봉)
```

월봉은 대문자 `M`, 년봉은 소문자 `y`를 API와 URL에 그대로 전달하며, 요약 영역에서도 분봉 `m`과 월봉 `M`을 구분한다. 카탈로그에 없는 타임프레임을 프론트에서 추가하지 않는다.

타임프레임 그룹 단위와 버튼 접근성 이름은 한국어 `초·분·시·일·주·월·년`, 영어 `s·m·h·d·w·M·y`로 표시한다. 영어 단위에 대문자 강제 변환을 적용하지 않는다.

월봉은 UTC 매월 1일 00:00, 년봉은 UTC 1월 1일 00:00에 시작한다. 미래 방향 추가 조회의 종료 시각은 30일/365일 고정 길이가 아닌 UTC 달력으로 계산한다. 추가 조회 시작은 마지막 캔들 시각 + 1초이며, 과거 조회와 지표 사전 조회는 시작 시각 - 1초를 `endTime`으로 사용해 경계 캔들 누락과 중복을 방지한다. 사전 조회 개수가 0이면 해당 요청은 생략한다.

주·월·년봉에는 저장된 완료 일봉까지 반영한 형성 중인 봉이 포함될 수 있다. 응답 구조는 같고 완성 여부 필드가 없으므로 프론트에서 완성봉으로 단정하지 않는다. 저장 이력이 요청 개수보다 짧아도 반환된 캔들을 정상 표시하며, 월봉·년봉은 유사 패턴 검색 대상에는 추가하지 않는다. 기준 계약은 백엔드 `weasel/DOCS/ko/market/front/market-data-api_ko.md`와 `weasel/DOCS/ko/batch/calendar-candle-backfill_ko.md`다.

## API 2. Market Candles

```text
GET /api/v1/market/candles?listingId={listingId}&timeframe={timeframe}&startTime={startTime}&endTime={endTime}
```

이 API는 검색 결과 등에서 지정한 정확한 시간 구간만 조회한다. 요청 구간이 비어 있으면 과거 데이터 존재 여부와 관계없이 `candles: []`를 반환하며, 일반 차트의 최초 최신 N개 조회에는 사용하지 않는다.

Query parameter:

| 이름 | 필수 | 설명 |
| --- | --- | --- |
| `listingId` | O | catalog의 `symbols[].id` |
| `timeframe` | O | catalog의 `supportedTimeframes` 중 하나 |
| `startTime` | O | UTC epoch seconds |
| `endTime` | O | UTC epoch seconds |

응답 예시:

```json
{
  "listingId": "binance-spot-btcusdt",
  "assetClass": "crypto",
  "exchange": "BINANCE",
  "instrumentType": "spot",
  "market": "spot",
  "symbol": "BTCUSDT",
  "dataProvider": "binance",
  "timeframe": "1h",
  "candles": [
    {
      "time": 1767229200,
      "open": 93500.12,
      "high": 94210.55,
      "low": 92840.31,
      "close": 93980.44,
      "volume": 18234.42
    }
  ]
}
```

캔들 정렬 규칙:

- `candles`는 시간 오름차순으로 반환한다.
- `time`은 JavaScript millisecond timestamp가 아니라 UTC epoch seconds다.
- 같은 응답 안에서 중복 `time`은 없어야 한다.
- 데이터가 없는 구간은 `candles: []`로 반환한다.

## API 3. Latest Market Candles

```text
GET /api/v1/market/candles/latest?listingId={listingId}&timeframe={timeframe}&limit={limit}&endTime={endTime}
```

일반 차트 최초 진입에서 `endTime` 이하에 실제로 존재하는 가장 최신 candle을 최대 `limit`개 조회한다. `endTime`을 생략하면 백엔드 서버의 현재 시각을 사용한다. 최근 시간 구간이 비어 있어도 더 과거에 저장된 candle이 있으면 그중 최신 데이터를 반환한다.

Query parameter:

| 이름 | 필수 | 설명 |
| --- | --- | --- |
| `listingId` | O | catalog의 `symbols[].id` |
| `timeframe` | O | catalog의 `supportedTimeframes` 중 하나 |
| `limit` | O | 반환할 최대 candle 수, 1~5,000 |
| `endTime` | X | UTC epoch seconds, 생략하면 서버 현재 시각 |

응답 구조와 candle 정렬 규칙은 API 2와 같다. 프론트의 `fetchLatestMarketCandles()`가 이 API를 호출하고, `fetchMarketCandles()`는 API 2의 정확한 구간 조회만 담당한다.

## Lazy Loading 동작

프론트는 Lightweight Charts의 visible logical range 변경 이벤트를 구독한다.

현재 구현:

- 차트의 visible logical range에서 과거/미래 부족분과 화면 폭의 25% 또는 최소 40개 버퍼를 계산한다.
- 이동 방향의 부족분을 최소 180개, 최대 1,000개로 제한해 한 번 요청하고 데이터 반영 뒤 자동 연속 보충하지 않는다.
- 이미 요청한 `listingId + timeframe + startTime + endTime` 조합은 중복 호출하지 않는다.
- 새로 받은 캔들은 `time` 기준으로 기존 캔들과 병합하고 오름차순 정렬한다.
- 차트 반영은 드래그·터치와 관성 이동이 끝난 뒤 120ms 동안 안정된 시점까지 지연한다. 최신 대기 데이터만 반영하며, 대기 중에는 기존 표시 범위를 기준으로 추가 요청하지 않는다. API 계약은 바뀌지 않는다.
- 표시 창은 최대 5,000개로 제한하고, 반대쪽에서 제거된 캔들은 현재 심볼·타임프레임 전용 메모리 캐시에 최대 5,000개까지 보관한다.
- 역방향 이동에 필요한 요청 수량 전체가 캐시에 있으면 API 없이 복원하며, 캔들 prepend/trimming 후에도 시간 anchor로 현재 viewport를 보존한다.
- 종목, 타임프레임, 조회 개수, 새로고침이 바뀌면 lazy loading 상태와 메모리 캐시를 초기화한다.

백엔드가 빈 배열을 반환하면 해당 방향으로는 더 이상 반복 요청하지 않는다. 단, 미래 방향은 시간이 지나면 새 데이터가 생길 수 있으므로 이후 실시간 갱신 또는 수동 새로고침 정책을 별도로 정해야 한다.

## 에러 응답

백엔드 market API 에러는 가능하면 아래 형식을 사용한다.

```json
{
  "code": "MARKET_TIMEFRAME_NOT_SUPPORTED",
  "message": "Unsupported market timeframe.",
  "details": {
    "timeframe": "10m"
  }
}
```

주요 코드:

| 코드 | 상황 |
| --- | --- |
| `MARKET_INVALID_REQUEST` | 요청 파라미터 검증 실패 |
| `MARKET_CATALOG_UNAVAILABLE` | catalog 조회 실패 |
| `MARKET_SYMBOL_NOT_FOUND` | listingId를 찾을 수 없음 |
| `MARKET_TIMEFRAME_NOT_SUPPORTED` | 해당 listing에서 지원하지 않는 timeframe |
| `MARKET_DATA_UNAVAILABLE` | provider 또는 저장소에서 데이터를 제공할 수 없음 |
| `MARKET_PROVIDER_RATE_LIMITED` | 외부 provider rate limit |

프론트는 현재 모든 market API 실패를 공통 chart error state로 표시한다. 이후 사용자 메시지를 세분화하려면 `code`별 i18n 문구를 추가한다.

## 완료된 프론트 작업

- [x] mock candle data 제거
- [x] `VITE_API_BASE_URL` 기반 market API 호출
- [x] catalog 기반 선택지 구성
- [x] `listingId + timeframe + startTime + endTime` 기반 candle 조회
- [x] 일반 차트 최초 진입의 `listingId + timeframe + limit` 기반 최신 candle 조회
- [x] 최신 조회와 검색 결과의 정확한 구간 조회 분리
- [x] `6h` 타임프레임 추가
- [x] 월봉 `1M`·년봉 `1y` 조회, UTC 달력 경계 처리, 한국어/영어 단위 표시
- [x] 데이터 없음 상태 표시
- [x] Lightweight Charts attribution logo 제거
- [x] 차트 이동 시 과거/미래 range lazy loading
- [x] lazy loading 중복 요청 방지
- [x] 과거 데이터 prepend 시 차트 위치 보정
- [x] visible range 부족분 기반 최대 1,000개 단일 요청
- [x] 표시 캔들 최대 5,000개 sliding window와 활성 심볼 전용 5,000개 메모리 캐시
- [x] 활성·표시 중인 지표 series만 생성하고 pan/tooltip/overlay 갱신의 React 렌더링 최소화
- [x] 서버 `defaultListingId` 기반 기본 listing 선택
- [x] 거래 미지원·상장폐지 listing 유지 및 상태 표시

## 남은 작업

### 백엔드

- [x] 거래 지원·미지원 listing을 함께 내려주고 `tradingSupported`, `status`로 구분하기
- [ ] 각 listing의 `supportedTimeframes`를 실제 조회 가능한 값으로 제한하기
- [ ] `/api/v1/market/candles`가 `startTime/endTime` range query를 안정적으로 처리하기
- [ ] empty range는 에러가 아니라 `candles: []`로 반환하기
- [ ] Binance spot, USDT-M perpetual, COIN-M perpetual의 symbol/listing mapping 검증하기
- [ ] 외부 provider rate limit, 장애, 데이터 누락 상태를 표준 에러 코드로 매핑하기
- [ ] candle cache 또는 DB 저장 정책 정하기
- [ ] 매우 큰 range 요청에 대한 최대 기간 또는 최대 candle 개수 제한 정하기

### 프론트

- [x] lazy loading 실패 시 작은 비차단 안내와 재시도 UI 제공
- [ ] API 에러 `code`별 사용자 메시지 분기 검토
- [ ] 미래 방향 empty 처리 정책 개선 검토. 예: 일정 시간 뒤 재시도, 실시간 stream 도입 후 재활성화
- [x] 현재 catalog 하위 symbol 목록을 프론트 검색형 combobox로 필터링
- [x] 거래량/이동평균 외 지표 구조와 설정 정책 구현. `CHART_INDICATOR_POLICY_ko.md` 참고
- [x] 표시 캔들을 최대 5,000개로 제한하고 이동 방향 반대쪽 구간을 제거하는 양방향 sliding window 적용
- [x] 제거된 캔들을 현재 심볼·타임프레임 전용 최대 5,000개 메모리 캐시에서 역방향 이동 시 재사용

### 검증

- [x] 실제 백엔드 로컬 서버와 `/charts` 수동 검증
- [ ] 최근 구간은 비어 있지만 과거 분봉이 있는 listing에서 일반 차트가 최신 저장 candle을 표시하는지 확인
- [ ] 검색 결과의 `startTime`, `endTime` 진입이 기존처럼 정확한 구간만 조회하는지 확인
- [ ] 과거 방향으로 여러 번 이동했을 때 중복 호출이 없는지 Network 탭에서 확인
- [ ] 데이터 없는 과거 구간에서 반복 호출이 멈추는지 확인
- [ ] 종목/타임프레임 변경 직후 이전 요청 응답이 새 차트에 섞이지 않는지 확인
- [ ] 모바일 폭에서 선택 UI와 차트 영역이 깨지지 않는지 확인
