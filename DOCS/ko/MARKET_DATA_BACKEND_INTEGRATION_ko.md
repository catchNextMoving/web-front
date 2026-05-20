# MARKET_DATA_BACKEND_INTEGRATION

이 문서는 백엔드 `weasel`의 market data API와 프론트엔드 `/charts` 화면의 연동 계약, 현재 구현 상태, 남은 작업을 정리한다.

## 현재 프론트 연동 상태

프론트엔드는 mock 데이터를 제거하고 실제 백엔드 market data API를 호출한다.

관련 파일:

- `src/lib/api/marketData.ts`
- `src/pages/MarketChartPage.tsx`
- `src/components/MarketCandlestickChart.tsx`
- `src/i18n/marketChart.ts`

현재 동작:

1. `/charts` 진입 시 `GET /api/v1/market/catalog`를 호출한다.
2. 백엔드 catalog 응답으로 자산군, 거래소, 상품 유형, 심볼, 지원 타임프레임 선택지를 구성한다.
3. 사용자가 선택한 `listingId`, `timeframe`, 조회 개수로 `startTime`, `endTime`을 계산한다.
4. `GET /api/v1/market/candles`를 호출해 OHLCV 캔들을 조회한다.
5. Lightweight Charts로 캔들, 거래량, 20 이동평균선을 표시한다.
6. 차트를 과거 또는 미래 방향으로 이동했을 때 현재 로컬 데이터가 부족하면 추가 candle range를 요청해 병합한다.
7. 응답 캔들이 비어 있으면 차트 영역에 "데이터가 없습니다" 상태를 표시한다.

환경 변수:

```text
VITE_API_BASE_URL=http://localhost:8080
```

`src/lib/api/marketData.ts`에는 더 이상 `localhost:8080` 하드코딩 fallback을 두지 않는다. 로컬 개발에서는 `.env.local`에 `VITE_API_BASE_URL`을 설정해야 한다.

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
  symbols: MarketListing[]
}
```

`symbols[].id`는 캔들 조회에 사용하는 안정적인 listing id다.

예시:

```text
binance-spot-btcusdt
binance-perp-btcusdt
binance-coinm-perp-btcusd
```

`symbols[].supportedTimeframes`는 해당 listing에서 실제 조회 가능한 타임프레임만 포함해야 한다. 프론트는 이 값에 있는 버튼만 렌더링한다.

현재 프론트 타임프레임 그룹:

```text
m: 5m, 15m, 30m
h: 1h, 2h, 4h, 6h, 8h, 12h
d: 1d, 3d
w: 1w
```

## API 2. Market Candles

```text
GET /api/v1/market/candles?listingId={listingId}&timeframe={timeframe}&startTime={startTime}&endTime={endTime}
```

캔들 조회는 최신 N개 방식이 아니라 시간 구간 방식이다. 프론트의 "조회 개수" UI는 API 호출 직전에 `timeframeStepSeconds * limit`로 시간 범위를 계산하는 데 사용한다.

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

## Lazy Loading 동작

프론트는 Lightweight Charts의 visible logical range 변경 이벤트를 구독한다.

현재 구현:

- 차트가 로컬 데이터의 과거 끝에 가까워지면 이전 구간을 요청한다.
- 차트가 로컬 데이터의 미래 끝에 가까워지면 다음 구간을 요청한다.
- 이미 요청한 `listingId + timeframe + startTime + endTime` 조합은 중복 호출하지 않는다.
- 새로 받은 캔들은 `time` 기준으로 기존 캔들과 병합하고 오름차순 정렬한다.
- 과거 캔들이 앞쪽에 추가되어도 현재 보던 화면 위치가 튀지 않도록 visible logical range를 보정한다.
- 종목, 타임프레임, 조회 개수, 새로고침이 바뀌면 lazy loading 상태를 초기화한다.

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
- [x] `6h` 타임프레임 추가
- [x] 데이터 없음 상태 표시
- [x] Lightweight Charts attribution logo 제거
- [x] 차트 이동 시 과거/미래 range lazy loading
- [x] lazy loading 중복 요청 방지
- [x] 과거 데이터 prepend 시 차트 위치 보정

## 남은 작업

### 백엔드

- [ ] catalog에 실제 제공 가능한 listing만 내려주기
- [ ] 각 listing의 `supportedTimeframes`를 실제 조회 가능한 값으로 제한하기
- [ ] `/api/v1/market/candles`가 `startTime/endTime` range query를 안정적으로 처리하기
- [ ] empty range는 에러가 아니라 `candles: []`로 반환하기
- [ ] Binance spot, USDT-M perpetual, COIN-M perpetual의 symbol/listing mapping 검증하기
- [ ] 외부 provider rate limit, 장애, 데이터 누락 상태를 표준 에러 코드로 매핑하기
- [ ] candle cache 또는 DB 저장 정책 정하기
- [ ] 매우 큰 range 요청에 대한 최대 기간 또는 최대 candle 개수 제한 정하기

### 프론트

- [ ] lazy loading 실패 시 작은 비차단 안내 UI 추가 검토
- [ ] API 에러 `code`별 사용자 메시지 분기 검토
- [ ] 미래 방향 empty 처리 정책 개선 검토. 예: 일정 시간 뒤 재시도, 실시간 stream 도입 후 재활성화
- [ ] 선택 가능한 symbol이 많아질 때 검색형 select 또는 combobox로 교체
- [ ] 거래량/이동평균 외 지표 추가 방식 설계
- [ ] 캔들 수가 매우 커질 때 메모리 관리 정책 검토. 예: 최대 보관 캔들 수, 오래된 구간 제거

### 검증

- [ ] 실제 백엔드 로컬 서버와 `/charts` 수동 검증
- [ ] 과거 방향으로 여러 번 이동했을 때 중복 호출이 없는지 Network 탭에서 확인
- [ ] 데이터 없는 과거 구간에서 반복 호출이 멈추는지 확인
- [ ] 종목/타임프레임 변경 직후 이전 요청 응답이 새 차트에 섞이지 않는지 확인
- [ ] 모바일 폭에서 선택 UI와 차트 영역이 깨지지 않는지 확인
