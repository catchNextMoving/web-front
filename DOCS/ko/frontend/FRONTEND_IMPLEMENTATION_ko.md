# FRONTEND_IMPLEMENTATION

## 목적
이 문서는 `web-frontend` 코드베이스의 현재 프론트엔드 구조와 주요 기능 단위를 정리한다.

작업 이력을 나열하기보다, 현재 코드가 어떤 책임을 나누고 있고 앞으로 인증, 결제, 토큰 기능을 어디에 연결하면 되는지 빠르게 파악하는 것을 목표로 한다.

## 관련 문서

- `DOCS/ko/frontend/FRONTEND_ARCHITECTURE_ko.md`: 라우팅, 상태 위치, API 경계, 확장 방향
- `DOCS/ko/frontend/FRONTEND_STYLING_ko.md`: CSS Modules, 전역 CSS 허용 기준, 스타일 파일 배치
- `DOCS/ko/frontend/FRONTEND_FEATURE_FLOWS_ko.md`: 로그인, 본인인증, 검색, 마이페이지, 약관 플로우
- `DOCS/ko/payment/PORTONE_INTEGRATION_TODO_ko.md`: PortOne 본인인증/결제 구현 TODO
- `DOCS/ko/payment/PG_REVIEW_CHECKLIST_ko.md`: PG 심사 준비 체크리스트

## 기술 스택
- React
- TypeScript
- Vite
- React Router
- 페이지/컴포넌트 스타일은 CSS Modules 사용, 전역 CSS는 최소화
- 브라우저 `fetch` 기반 API 호출

## 주요 디렉터리
```text
src
|-- components
|-- features
|-- i18n
|-- lib/api
|-- pages
|-- utils
|-- AppRoutes.tsx
|-- routes.ts
|-- App.tsx
|-- App.css
|-- index.css
|-- main.tsx
`-- types.ts
```

## 앱 엔트리와 라우팅
### `src/main.tsx`
React 앱을 마운트하고 `BrowserRouter`를 적용하는 진입점이다.

### `src/App.tsx`
앱의 최상위 조립 지점이다.

담당하는 역할:
- `useLocation()` 기반 현재 페이지 판별
- SPA `page_view` analytics 연결
- 토스트 메시지 관리
- 전역 본인인증 유도 모달 조립
- 인증/검색 feature hook과 라우트 컴포넌트 연결

### `src/AppRoutes.tsx`
React Router의 `<Routes>`와 `<Route>`를 정의한다. 각 route에 page 컴포넌트를 연결하고, 필요한 상위 상태와 핸들러를 props로 전달한다.

### `src/routes.ts`
`Page` 타입과 실제 URL 경로 사이의 변환을 담당한다.

현재 페이지 타입은 `src/types.ts`의 `Page`에 정의되어 있다.

```ts
export type Page =
  | 'account'
  | 'authCallback'
  | 'home'
  | 'legal'
  | 'marketChart'
  | 'privacy'
  | 'refundPolicy'
  | 'terms'
  | 'workspace'
```

현재 경로 매핑:
- `/` -> `home`
- `/workspace` -> `workspace`
- `/account` -> `account`
- `/auth/callback` -> `authCallback`
- `/charts` -> `marketChart`
- `/legal` -> `legal`
- `/terms` -> `terms`
- `/privacy` -> `privacy`
- `/refund-policy` -> `refundPolicy`

## 기능 흐름 훅

### `src/features/auth/useAuthFlow.ts`
인증 관련 상위 흐름을 담당한다.

주요 역할:
- 앱 최초 진입 시 현재 사용자 조회
- `/auth/callback` 진입 시 사용자 조회 후 `/`로 replace 이동
- 로그인 시작, 로그인 완료/실패, 로그아웃 analytics 이벤트 전송
- 본인인증 유도 모달 노출 상태 관리
- 본인인증 시작 API 호출과 toast 처리

### `src/features/search/useChartSearchFlow.ts`
차트 이미지 업로드와 백엔드 chat/search 흐름을 담당한다.

주요 역할:
- 업로드 파일과 미리보기 URL 관리
- 이미지 첨부 준비 중 전송 비활성화
- chat thread와 message 목록 로딩 상태 관리
- 검색 환경설정을 담은 `contentJson`과 이미지를 multipart 메시지로 전송
- 선택 thread의 `chart-search` SSE 이벤트 구독
- `assistantMessageId` 기준으로 ASSISTANT 메시지 `contentJson` 갱신
- SSE를 사용할 수 없거나 연결 에러가 나면 RUNNING 요청에 대해 `GET /api/v1/chart-search/requests/{requestId}` polling fallback 사용
- 업로드/검색 analytics 이벤트 전송

## 페이지 구성
### `src/pages/HomePage.tsx`
서비스 첫 화면이다.

주요 역할:
- 헤더 표시
- 반응형 히어로 문구 표시
- 차트 이미지 업로드 UI 표시
- 분석 시작 버튼 제공
- 사업자/푸터 정보 표시

### `src/pages/WorkspacePage.tsx`
차트 분석 워크스페이스 화면이다.

주요 역할:
- 백엔드 chat thread 표시
- 현재 첨부 이미지와 프롬프트 입력
- 검색 환경설정 구성
- chat API를 통해 이미지 필수 검색 요청 제출
- USER 메시지와 ASSISTANT 검색 상태 표시
- 상위 검색 결과는 차트 카드로, 나머지 결과는 접히는 목록으로 표시

### `src/pages/AccountPage.tsx`
마이페이지 화면이다.

주요 역할:
- 로그인 필요 상태 표시
- 사용자 기본 정보 표시
- 휴대폰 본인인증 상태 표시
- 보유 토큰 표시
- 결제 정보와 토큰 사용 내역이 들어갈 영역 제공

현재 결제 내역과 토큰 사용 내역은 백엔드 API가 확정되면 실제 데이터로 교체할 수 있도록 자리만 잡혀 있다.

### `src/pages/MarketChartPage.tsx`
시장 차트 조회 화면이다.

주요 역할:
- 백엔드에서 market catalog 조회
- catalog 기반 자산군, 거래소, 상품 유형, 검색형 심볼, 타임프레임, 조회 개수 컨트롤 구성
- 검색 결과 이동 query params인 `listingId`, `timeframe`, `startTime`, `endTime` 조회
- market data API로 OHLCV candle range 조회
- Lightweight Charts로 캔들, 거래량, 20 이동평균 표시
- 차트 이동 시 과거/미래 candle range 추가 조회

검색 결과 이동 URL 계약:

```text
/charts?listingId={listingId}&timeframe={timeframe}&startTime={startTime}&endTime={endTime}&highlightStartTime={highlightStartTime}&highlightEndTime={highlightEndTime}
```

현재 차트 페이지는 `listingId`, `symbol`, `timeframe`, `startTime`, `endTime`으로 초기 선택과 첫 candle range 조회를 수행한다. `highlightStartTime`, `highlightEndTime`은 향후 강조 구간 overlay 용도로 URL 계약에만 보존되어 있다.

### `src/components/MarketCandlestickChart.tsx`
시장 candle 차트 렌더링 컴포넌트다.

주요 역할:
- 백엔드 OHLCV candle을 Lightweight Charts series 데이터로 변환
- candlestick, volume, moving average series 표시
- visible range 변경을 구독해 lazy loading callback 호출
- 과거 candle prepend 시 기존 차트 위치 보정

## 공통 컴포넌트
### `src/components/AppHeader.tsx`
상단 헤더 컴포넌트다.

담당하는 역할:
- 브랜드 로고
- 주요 화면 이동. 현재 헤더에는 요금제, 차트, 작업실 링크를 노출한다.
- 모바일에서는 주요 화면 이동 메뉴를 한 줄 가로 스크롤 목록으로 표시한다.
- Google 로그인 버튼
- 로그아웃 버튼
- 언어 전환 버튼. 모바일에서는 언어 전환과 Google 로그인 영역을 같은 줄에 배치한다.

### `src/components/PhoneVerificationPromptModal.tsx`
회원가입/로그인 직후 본인인증을 유도하는 모달이다.

정책:
- 사용자가 로그인되어 있고 `identityVerified`가 false인 경우 대상이 된다.
- 사용자별 localStorage 키로 1회 노출 여부를 기록한다.
- 닫은 사용자는 자동 모달이 다시 뜨지 않는다.
- 마이페이지에서는 언제든 다시 인증을 시작할 수 있다.

현재 localStorage 키:

```text
catchnexttrading:phone-verification-prompt-seen:{userId}
```

백엔드가 신규가입 여부 또는 인증 유도 정책 플래그를 제공하면, localStorage 기반 판별은 서버 응답 기반 판별로 교체하는 것이 좋다.

### `src/components/ToastViewport.tsx`
전역 토스트 메시지 표시 컴포넌트다.

### `src/components/Summary.tsx`
분석 결과 요약과 지표 표시용 작은 UI 컴포넌트다.

## API 레이어
API 호출은 `src/lib/api` 아래에 둔다.

### `src/lib/api/auth.ts`
인증과 사용자 정보 API를 담당한다.

현재 주요 타입:
- `AuthProvider`
- `AuthUser`
- `PhoneVerificationStartResponse`

현재 주요 함수:
- `getGoogleLoginUrl()`
- `getCurrentUser()`
- `logout()`
- `startPhoneVerification()`

`getCurrentUser()`는 다음 백엔드 API를 호출한다.

```text
GET /api/v1/auth/me
```

`startPhoneVerification()`는 현재 다음 API를 호출하도록 연결되어 있다.

```text
POST /api/v1/auth/phone-verification/start
```

다만 백엔드 문서 기준으로 한국 PortOne 본인인증은 아래 API 형태가 준비되어 있다.

```text
POST /api/v1/identity-verifications/kr/portone/prepare
POST /api/v1/identity-verifications/kr/portone/complete
```

따라서 실제 PortOne SDK 연동 시에는 프론트 API 함수명을 유지하되 내부 호출을 `prepare -> PortOne SDK 실행 -> complete -> /me 재조회` 흐름으로 정리하는 것이 좋다.

### `src/lib/api/chat.ts`
작업실 이미지 검색 흐름의 백엔드 chat thread와 message API를 담당한다.

주요 타입:
- `ChatThread`
- `ChatMessage`
- `ChatAttachment`
- `ChatMessageInput`

현재 주요 함수:
- `fetchChatThreads()`
- `fetchChatMessages()`
- `createChatThread()`
- `createChatMessage()`
- `chatAttachmentUrl()`

### `src/lib/api/marketData.ts`
`/charts` 화면의 market catalog와 candle API를 담당한다.

현재 주요 타입:
- `MarketCatalog`
- `MarketListing`
- `MarketCandle`
- `MarketCandleRequest`
- `MarketCandleResponse`
- `MarketTimeframe`

현재 주요 함수:
- `fetchMarketCatalog()`
- `fetchMarketCandles()`

현재 API:

```text
GET /api/v1/market/catalog
GET /api/v1/market/candles?listingId={listingId}&timeframe={timeframe}&startTime={startTime}&endTime={endTime}
```

API origin은 `VITE_API_BASE_URL`을 사용한다. 이 API 파일에는 localhost fallback을 두지 않는다.

## 본인인증 플로우
현재 프론트엔드 기준 플로우:

1. Google 로그인 완료 후 `/auth/callback` 진입
2. `getCurrentUser()`로 현재 사용자 조회
3. `identityVerified`가 false이고 사용자별 모달 노출 기록이 없으면 본인인증 유도 모달 표시
4. 사용자가 `지금 인증하기`를 누르면 `startPhoneVerification()` 실행
5. 백엔드가 `redirectUrl`을 반환하면 해당 URL로 이동
6. `redirectUrl`이 없으면 임시 안내 토스트 표시

권장 최종 플로우:

1. 프론트가 prepare API 호출
2. 백엔드가 `storeId`, `channelKey`, `identityVerificationId` 반환
3. 프론트가 PortOne 본인인증 SDK 실행
4. 프론트가 complete API에 `identityVerificationId` 전달
5. 백엔드가 PortOne REST API로 결과를 검증
6. 신규 CI이면 무료 토큰 3개 지급
7. 프론트가 `/me`를 다시 조회해 `identityVerified`, `tokenBalance` 갱신

## 토큰과 결제 화면 정책
현재 마이페이지는 다음 정보를 담도록 설계되어 있다.

- 보유 토큰
- 휴대폰 본인인증 상태
- 기본 계정 정보
- 결제 정보
- 토큰 사용 내역

결제/충전 기능이 확정되면 다음 화면 단위가 추가될 수 있다.

- 토큰 상품 선택
- PortOne 결제 요청
- 결제 완료 후 토큰 지급 결과
- 결제 내역
- 환불/취소 상태

백엔드 정책상 결제 거래 기록과 토큰 원장은 분리되어야 하므로, 프론트에서도 결제 내역과 토큰 사용/지급 내역을 같은 목록으로 섞지 않는 편이 좋다.

## i18n
문구는 `src/i18n` 아래에서 관리한다.

현재 구조:
- `common.ts`
- `auth.ts`
- `home.ts`
- `marketChart.ts`
- `workspace.ts`
- `chartSearch.ts`
- `messages.ts`
- `schema.ts`

새로운 사용자 노출 문구는 가능하면 i18n 메시지로 추가하고, 한국어와 영어를 함께 갱신한다.

한국어와 영어 문구를 수정할 때는 i18n 파일 인코딩을 UTF-8로 유지한다.

## 스타일
기본 스타일은 `src/index.css`에 있고, 최소 공통 유틸리티는 `src/App.css`에 둔다.
페이지와 컴포넌트 스타일은 소유 파일 옆의 `*.module.css`에 둔다.

현재 스타일링 방식:
- 페이지/컴포넌트 단위 CSS Modules
- 공통 focus, eyebrow 같은 최소 전역 유틸리티만 유지
- 카드 반경은 대부분 8px 이하 유지
- 홈 화면은 배경 이미지 기반 히어로 레이아웃
- 워크스페이스는 어두운 작업 화면
- 마이페이지는 계정/결제 정보를 스캔하기 쉬운 패널형 레이아웃

## 앞으로 정리하면 좋은 지점
- 본인인증 API를 백엔드의 PortOne prepare/complete 흐름에 맞춰 확정
- 결제 API가 확정되면 `src/lib/api/payment.ts` 또는 `src/lib/api/billing.ts` 추가
- 토큰 원장 API가 확정되면 `src/lib/api/credit.ts` 추가
- 마이페이지 문구를 i18n으로 완전히 이전
- 결제/본인인증 redirect 화면을 추가할 때 `src/AppRoutes.tsx`와 `src/routes.ts`를 함께 갱신
