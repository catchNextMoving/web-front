# MARKET_DATA_API_TODO

이 문서는 `/charts` 시장 차트 조회 기능을 실제 서비스 수준으로 올리기 위해 남은 API, 프론트, 검증 작업을 정리한다.

상세 API 계약과 현재 연동 상태는 `DOCS/ko/market-data/MARKET_DATA_BACKEND_INTEGRATION_ko.md`를 기준으로 본다.

## 현재 범위

1차 지원 범위:

- 자산군: 가상화폐
- 거래소: Binance
- 상품 유형:
  - 현물
  - USDT-M 무기한 선물
  - COIN-M 무기한 선물
- 차트 데이터:
  - OHLCV
  - `time`은 UTC epoch seconds
- 타임프레임:
  - `5m`, `15m`, `30m`
  - `1h`, `2h`, `4h`, `6h`, `8h`, `12h`
  - `1d`, `3d`
  - `1w`
  - `1M`, `1y` (차트 조회용 월봉·년봉, 유사 패턴 검색 대상 제외)

추후 확장 후보:

- 주식, ETF, 지수, 외환
- Upbit, Coinbase, NASDAQ, NYSE, KRX
- 실시간 candle update
- 즐겨찾기, 최근 조회 심볼
- 대량 심볼 검색 UI

## 현재 프론트 구현 상태

관련 파일:

- `src/modules/market/api/marketData.ts`
- `src/modules/market/pages/MarketChartPage.tsx`
- `src/modules/market/components/MarketCandlestickChart.tsx`
- `src/modules/market/components/MarketCandlestickChart.module.css`
- `src/modules/market/pages/MarketChartPage.module.css`
- `src/modules/market/messages.ts`

구현 완료:

- [x] `/api/v1/market/catalog` 호출
- [x] `/api/v1/market/candles` 호출
- [x] `/api/v1/market/candles/latest` 호출
- [x] mock candle 제거
- [x] `.env.local`의 `VITE_API_BASE_URL` 사용
- [x] catalog 기반 자산군/거래소/상품 유형/심볼 선택
- [x] 현재 선택 범위 안에서 심볼 검색형 combobox 제공
- [x] listing별 지원 타임프레임만 표시
- [x] 월봉·년봉의 UTC 달력 조회 경계와 한국어/영어 타임프레임 단위 표시
- [x] Lightweight Charts 기반 캔들 차트 표시
- [x] 거래량과 MA 기본 toggle
- [x] OHLCV 기반 보조지표 선택·설정·localStorage 저장
- [x] 데이터 없음 상태 표시
- [x] 과거/미래 방향 lazy loading
- [x] lazy loading 중복 요청 방지
- [x] 과거 데이터 추가 시 차트 위치 보정

## 백엔드 API TODO

### 1. Catalog 품질 보강

- [x] 거래 지원·미지원 listing을 모두 `symbols`에 포함하고 `tradingSupported`, `status`로 구분한다.
- [x] 일반 진입용 `defaultListingId`를 catalog 최상위에 제공한다.
- [ ] listing id는 안정적으로 유지한다. 예: `binance-spot-btcusdt`.
- [ ] `displayName`은 사용자에게 보일 이름으로 제공한다. 예: `BTC/USDT`, `BTC/USDT Perp`.
- [ ] `supportedTimeframes`는 해당 listing에서 실제 조회 가능한 값만 포함한다.
- [ ] 현물, USDT-M, COIN-M의 `instrumentType`, `market`, `symbol` 매핑을 명확히 한다.

권장 listing 예시:

```json
{
  "id": "binance-spot-btcusdt",
  "assetClass": "crypto",
  "exchange": "BINANCE",
  "instrumentType": "spot",
  "market": "spot",
  "symbol": "BTCUSDT",
  "displayName": "BTC/USDT",
  "baseSymbol": "BTC",
  "quoteSymbol": "USDT",
  "dataProvider": "binance",
  "tradingSupported": true,
  "status": "TRADING",
  "supportedTimeframes": ["5m", "15m", "30m", "1h", "2h", "4h", "6h", "8h", "12h", "1d", "3d", "1w"]
}
```

`DELISTED`를 포함한 미지원 listing도 과거 차트 조회를 위해 목록에 유지한다.

### 2. Candle range query 안정화

- [ ] `listingId`, `timeframe`, `startTime`, `endTime` 필수 검증
- [ ] `startTime < endTime` 검증
- [ ] `timeframe`이 listing의 `supportedTimeframes`에 포함되는지 검증
- [ ] 응답 candle을 시간 오름차순으로 정렬
- [ ] 중복 `time` 제거
- [ ] 데이터 없는 구간은 `candles: []`로 반환
- [ ] 너무 큰 range 요청은 명확한 정책으로 제한

프론트 호출 형태:

```text
GET /api/v1/market/candles?listingId=binance-spot-btcusdt&timeframe=1h&startTime=1760000000&endTime=1761000000
```

이 API는 검색 결과 등에서 지정한 정확한 시간 구간 조회에 사용한다.

### 3. 최신 candle query

일반 차트 최초 진입은 최근 시각에서 계산한 임의의 시간 구간이 아니라 실제로 존재하는 최신 candle을 조회한다.

```text
GET /api/v1/market/candles/latest?listingId=binance-spot-btcusdt&timeframe=5m&limit=200
```

구현 완료:

- [x] `listingId`, `timeframe`, `limit`, 선택적 `endTime` 검증
- [x] `endTime` 이하에서 실제로 존재하는 최신 candle을 최대 `limit`개 조회
- [x] 최근 구간이 비어 있어도 저장된 과거 candle 반환
- [x] 응답 candle을 시간 오름차순으로 정렬
- [x] `limit`을 1~5,000으로 제한
- [x] 일반 최신 차트와 검색 결과의 정확한 구간 조회를 프론트에서 분리

### 4. Lazy loading 대응

프론트는 차트 이동 중 visible logical range의 부족분과 화면 밖 버퍼를 계산해 한 방향으로 한 번, 최대 1,000개의 아래 요청을 보낼 수 있다.

- 과거 방향: 현재 보유한 가장 오래된 candle 이전 구간
- 미래 방향: 현재 보유한 가장 최신 candle 이후 구간

백엔드에서 필요한 처리:

- [ ] 같은 range 요청이 반복되어도 안정적으로 같은 결과 반환
- [ ] provider에 없는 과거/미래 구간은 `candles: []` 반환
- [ ] 미래 데이터가 아직 없는 것은 에러로 보지 않기
- [ ] provider rate limit이 걸리면 표준 에러 코드 반환
- [ ] 가능한 경우 DB/cache에서 먼저 조회하고 부족한 구간만 provider에서 보강

### 5. 에러 코드 표준화

권장 형식:

```json
{
  "code": "MARKET_TIMEFRAME_NOT_SUPPORTED",
  "message": "Unsupported market timeframe.",
  "details": {
    "timeframe": "10m"
  }
}
```

권장 코드:

- `MARKET_INVALID_REQUEST`
- `MARKET_CATALOG_UNAVAILABLE`
- `MARKET_SYMBOL_NOT_FOUND`
- `MARKET_TIMEFRAME_NOT_SUPPORTED`
- `MARKET_DATA_UNAVAILABLE`
- `MARKET_PROVIDER_RATE_LIMITED`

## 프론트 TODO

### 우선순위 높음

- [x] 실제 백엔드 서버와 `/charts` 수동 검증
- [ ] catalog 응답이 비어 있을 때 선택 UI가 자연스럽게 비활성화되는지 확인
- [ ] candle 응답이 빈 배열일 때 "데이터가 없습니다" 상태 확인
- [ ] 과거 lazy loading이 여러 번 연속으로 동작하는지 확인
- [ ] 종목/타임프레임 변경 중 이전 요청 응답이 섞이지 않는지 확인

### 우선순위 중간

- [ ] lazy loading 중 작은 로딩 표시 추가 검토
- [x] lazy loading 실패를 전체 차트 에러로 만들지 않고 비차단 안내와 재시도로 표시
- [x] 현재 catalog 하위 symbol 목록을 프론트 검색형 combobox로 필터링
- [ ] API 에러 `code`별 i18n 메시지 추가
- [x] 동일 심볼·타임프레임의 표시 candle을 최대 5,000개로 제한하고 양방향 sliding window 적용
- [x] 표시 창에서 제거된 candle을 현재 심볼·타임프레임 전용 최대 5,000개 메모리 캐시에서 재사용
- [x] visible range 부족분 기반 요청량을 최소 180개, 최대 1,000개로 제한하고 데이터 반영 후 자동 보충하지 않음

### 우선순위 낮음

- [ ] 실시간 candle update 방식 설계. 예: polling, SSE, WebSocket
- [x] 보조지표 구조와 설정 정책 구현. 상세 기준은 `CHART_INDICATOR_POLICY_ko.md` 참고
- [ ] 최근 조회 심볼 저장
- [ ] 관심 심볼 또는 즐겨찾기

## 수동 검증 체크리스트

1. `.env.local`에 `VITE_API_BASE_URL`이 설정되어 있는지 확인한다.
2. 백엔드 서버가 실행 중인지 확인한다.
3. `/charts`에 진입한다.
4. 자산군, 거래소, 상품 유형, 심볼 선택 컨트롤에 값이 표시되는지 확인한다.
5. 심볼 또는 타임프레임을 선택하면 캔들이 자동으로 표시되는지 확인한다.
6. 최근 구간은 비어 있지만 과거 분봉이 있는 심볼에서 최신 저장 candle이 표시되는지 확인한다.
7. 검색 결과 URL의 `startTime`, `endTime`으로 진입하면 해당 정확한 구간만 조회되는지 확인한다.
8. 차트를 왼쪽 과거 방향으로 충분히 이동해 추가 API 호출이 발생하는지 확인한다.
9. 과거 데이터가 추가되어도 화면 위치가 갑자기 처음으로 돌아가지 않는지 확인한다.
10. 차트를 오른쪽 미래 방향으로 이동했을 때 빈 데이터 응답을 정상 처리하는지 확인한다.
11. 타임프레임을 바꾼 뒤 기존 요청 응답이 섞이지 않는지 확인한다.
12. 모바일 폭에서 컨트롤과 차트가 겹치지 않는지 확인한다.
