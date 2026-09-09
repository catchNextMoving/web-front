# FRONTEND_ARCHITECTURE

이 문서는 `web-frontend`의 런타임 구조, 라우팅, 상태 위치, API 경계, 확장 규칙을 설명한다.

## 전체 구조

프론트엔드는 React + TypeScript + Vite 기반의 SPA다.

```text
src
|-- components          여러 도메인이 공유하는 UI 컴포넌트
|-- config              제품 모드와 기능 플래그 등 런타임 설정
|-- features            도메인 단위 상태, 흐름, 전용 컴포넌트
|   |-- admin
|   |-- auth
|   |-- community
|   |-- home
|   |-- identity
|   |-- market
|   |-- payment
|   `-- search
|-- i18n                도메인별 사용자 노출 문구 파일
|-- lib/api             백엔드 API 클라이언트
|-- pages               라우트 화면과 화면 전용 보조 컴포넌트
|   |-- account
|   |-- admin
|   |-- community
|   |-- home
|   |-- identity
|   |-- legal
|   |-- market
|   |-- payment
|   `-- workspace
|-- utils               포맷 등 순수 유틸
|-- AppRoutes.tsx       React Router 라우트 테이블
|-- routes.ts           Page 타입과 URL 경로 매핑
|-- App.tsx             앱 조립, 전역 토스트/모달, 최상위 연결
|-- App.css             최소 전역 유틸리티
|-- App.module.css      App 전용 스타일
|-- index.css           리셋, CSS 변수, 전역 기본값
|-- main.tsx            React 앱 엔트리
`-- types.ts            앱 공통 타입

scripts
|-- account
|-- admin
|-- api
|-- auth
|-- common
|-- community
|-- market
|-- search
`-- workspace           도메인별 계약·UI 테스트
```

도메인 분류는 코드의 책임을 기준으로 한다. 라우트 화면과 그 화면에서만 쓰는 보조 컴포넌트는 `src/pages/{domain}`에 두고, 여러 화면을 잇는 상태·흐름이나 도메인 전용 재사용 UI는 `src/features/{domain}`에 둔다. `src/components`에는 둘 이상의 도메인에서 실제로 공유하는 UI만 남긴다. 테스트는 대상 코드와 같은 이름의 `scripts/{domain}`에 둔다. API와 i18n은 이미 파일명이 도메인 경계를 드러내므로 파일 수가 충분히 커지기 전까지 불필요한 한 파일짜리 하위 폴더를 만들지 않는다.

## 앱 엔트리

`src/main.tsx`는 React 앱을 `#root`에 마운트하고 `BrowserRouter`로 앱을 감싼다. 앱 레벨 provider가 추가되면 이 파일 또는 `App.tsx` 위쪽에 배치한다.

현재는 전역 상태 관리 라이브러리를 사용하지 않는다. 인증과 검색처럼 여러 화면을 잇는 흐름은 `src/features/*`의 훅으로 분리하고, `App.tsx`는 앱 조립과 전역 토스트/모달 연결에 집중한다.

## 라우팅

현재는 `react-router-dom`의 `BrowserRouter`, `Routes`, `Route`, `Link`, `NavLink`, `useLocation`, `useNavigate`를 사용한다.

라우트 정의 위치:

- `src/types.ts`의 `Page`
- `src/routes.ts`의 `pageFromPath()`
- `src/routes.ts`의 `pathFromPage()`
- `src/AppRoutes.tsx`의 `<Routes>` 테이블

현재 주요 경로:

```text
/                      home
/workspace             workspace
/admin                 admin
/admin/batch/binance   adminBinanceBatch
/account               account
/auth/callback         authCallback
/charts                marketChart
/identity-verification/redirect identityVerificationRedirect
/payment/redirect      paymentRedirect
/pricing               pricing
/legal                 legal
/terms                 terms
/privacy               privacy
/refund-policy         refundPolicy
```

새 화면을 추가할 때는 `Page`, `src/routes.ts`, `src/AppRoutes.tsx`를 함께 수정한다. 헤더/푸터/약관 탭 같은 내부 이동은 가능한 한 React Router의 `Link` 또는 `NavLink`를 사용한다.

## SPA 서버 설정

`/terms`, `/account` 같은 프론트 화면 경로로 직접 접속하거나 새로고침할 수 있어야 한다.

운영 서버 또는 Nginx는 정적 파일이 없는 프론트 경로에 대해 `index.html`을 반환해야 한다.

예시:

```nginx
try_files $uri $uri/ /index.html;
```

백엔드 API 경로(`/api/...`)는 SPA fallback 대상이 아니어야 한다.

## 상태 관리

현재 주요 상태 위치:

- `App.tsx`: locale, 토스트 메시지, 전역 모달 조립, 라우터/analytics 연결
- `src/features/auth/useAuthFlow.ts`: 로그인 사용자, 인증 콜백 처리, 로그아웃
- `src/features/identity/useIdentityVerificationPrompt.ts`: 로그인 직후 본인인증 유도 상태와 인증 실행
- `src/features/identity/identityVerificationFlow.ts`: 한국 다날 본인인증 prepare, PortOne SDK 실행, complete 처리
- `src/features/identity/useIdentityVerificationRedirectResult.ts`: `/identity-verification/redirect` 복귀 결과 확인, complete, 사용자 상태 갱신
- `src/features/search/useChartAttachment.ts`: 업로드 파일 검증, 미리보기 URL, 이미지 첨부 준비 상태
- `src/features/search/useChartSearchFlow.ts`: 검색 제출 조립, 검색 환경설정, ASSISTANT 메시지 상태 병합
- `src/features/search/useChartSearchRealtime.ts`: ASSISTANT 검색 SSE 수명주기와 request polling fallback
- `src/features/workspace/useWorkspaceThreads.ts`: chat thread 목록·선택·삭제·개수 제한·제목 갱신
- `src/features/workspace/useWorkspaceMessages.ts`: 선택 thread 메시지 조회와 요청 상태
- `src/features/market/useMarketCandles.ts`: `/charts` 최신 N개 또는 지정 구간 candle 조회, 부족분 기반 과거/미래 lazy loading, 활성 심볼 캐시 조립, stale response 방지
- `src/features/market/useMarketCandlePreview.ts`: 워크스페이스 검색 결과 미니 차트 candle 조회
- `src/features/market/marketCandleCache.ts`: 표시 창에서 제거된 캔들의 현재 심볼·타임프레임 전용 메모리 캐시 선택·상한 관리
- `src/features/payment/usePricingPayment.ts`: `/pricing` 결제 준비, PortOne SDK 호출, confirm/start, 사용자 상태 갱신
- `src/features/payment/usePaymentRedirectResult.ts`: `/payment/redirect` 복귀 결과 확인, confirm/start, pending 상태 정리
- `src/features/payment/subscriptionActions.ts`: 구독 시작과 사용자 정보 갱신의 공통 처리. 비활성 해지·플랜 변경 UI를 위한 갱신 함수도 준비
- `src/pages/account/AccountProfileForm.tsx`: 프로필 폼과 서버 오류 상태
- `src/features/account/communityActivity`: 마이페이지 커뮤니티 활동 표시와 조회 상태 훅

규칙:

- 여러 페이지가 함께 사용하는 흐름은 기능 단위 훅 또는 feature 모듈로 분리한다.
- 특정 화면에서만 쓰는 상태는 해당 page 컴포넌트에 둔다.
- 백엔드 응답 캐시와 재검증이 필요해지면 React Query 같은 도구 도입을 검토한다.
- 결제/본인인증처럼 흐름이 길어지는 기능은 `src/features/{feature}`에 훅과 화면 보조 모듈을 둔다.

## API 경계

API 호출은 `src/lib/api` 아래 도메인 파일에 둔다.

현재 파일:

- `auth.ts`: 로그인 URL, 현재 사용자 조회, 로그아웃
- `identity.ts`: PortOne 다날 한국 본인인증 prepare/complete
- `marketData.ts`: `/charts` 시장 catalog, 최신 candle, 정확한 candle range 조회
- `chat.ts`: 작업실 chat thread 조회/제목 수정, message, multipart 이미지 검색 요청, 첨부 URL
- `payment.ts`: 단건 토큰 결제, 구독, 환불/해지, 결제 내역

추가 예정:

- `credit.ts` 또는 `token.ts`: 토큰 원장, 사용/지급 내역

규칙:

- UI 컴포넌트에서 `fetch`를 직접 호출하지 않는다.
- API 요청/응답 타입은 API 파일에서 명시한다.
- API 파일은 가능한 한 화면 문구나 UI 상태를 몰라야 한다.
- 백엔드 계약이 바뀌면 API 파일과 관련 타입을 먼저 고친 뒤 페이지를 수정한다.

## 페이지 책임

### `HomePage`

- 서비스 첫 화면
- 차트 이미지 업로드
- 업로드 컨트롤 아래 깨끗한 차트 원본 사용 안내
- 분석 시작
- 사업자 푸터 표시

### `WorkspacePage`

- 백엔드 chat thread 목록 표시
- thread 이름변경과 바깥 클릭/`Escape` 메뉴 닫기
- USER 첨부 이미지 원본 파일명 표시
- composer의 `+` 버튼, 입력창 드래그 앤 드롭 또는 클립보드 붙여넣기로 현재 이미지 입력
- 프롬프트 입력
- 검색 환경설정 컨트롤
- 빈 세션의 베타, 이미지 품질, 검색 옵션, 지원 시장 안내
- 메시지 영역을 줄이지 않고 composer 위에 겹쳐지는 검색 환경설정 오버레이
- USER/ASSISTANT 메시지 타임라인
- ASSISTANT 결과 렌더링은 `WorkspaceSearchResults`가 담당

### `AccountPage`

- 로그인 필요 상태
- 읽기 전용 이름/이메일과 수정 가능한 닉네임/전화번호
- 프로필 변경 API와 전역 인증 사용자 갱신
- `AccountCountryCallingCodeDropdown`의 국가번호 선택과 키보드 상호작용
- `accountPhoneNumber`의 `libphonenumber-js` 기반 검증 및 E.164 정규화
- `AccountCommunityActivity`의 탭별 10개 단위 서버 페이지네이션
- 본인인증, 토큰 잔액, 결제 정보, 결제 내역의 현재 이용 불가 표시

프로필, 국가번호 입력, 커뮤니티 활동은 페이지에서 분리된 컴포넌트와 CSS Module이 담당한다. 이용 불가 패널은 관련 API를 호출하지 않는다.

### `MarketChartPage`

- 시장 catalog 조회
- 자산군, 거래소, 상품 유형, 심볼, 타임프레임 선택은 `MarketChartControls`가 담당
- catalog 선택은 `useMarketCatalogSelection`, 검색형 심볼 상호작용은 `useMarketSymbolCombobox`가 담당
- 지표 설정 저장과 현재 설정 기반 캔들 워밍업 계산은 `useMarketChartPreferences`가 담당
- 일반 진입은 실제로 존재하는 최신 N개 candle을 조회하고, 검색 결과 진입은 URL의 정확한 시간 구간을 조회
- market data API 기반 캔들 차트 표시
- OHLCV 기반 추세·모멘텀·변동성·거래량 지표 선택과 설정은 `MarketIndicatorToolbar`가 담당
- 선택 listing과 캔들 요약 표시는 `MarketChartMetrics`가 담당
- 부족분 기반 과거/미래 candle lazy loading, 최대 5,000개 표시 창과 활성 심볼 캐시, 비차단 오류 안내와 재시도는 `useMarketCandles`가 담당
- 지표 상세 계약은 `../market-data/CHART_INDICATOR_POLICY_ko.md` 참고

### `PricingPage`

- 요금제와 토큰 충전 안내
- 단건 토큰 결제 시작
- 월정액 구독 결제수단 등록과 구독 시작
- 단건 상품 선택 후 결제 직전 유효기간, 환불 기준, 즉시 지급 안내 동의 확인

### `PaymentRedirectPage`

- PortOne 모바일/redirect 결제 복귀 처리
- 단건 결제 confirm 호출
- 구독 빌링키 수신 후 subscription start 호출
- 결제 결과 확인 후 마이페이지/요금제 이동 제공

### `IdentityVerificationRedirectPage`

- PortOne 다날 본인인증 모바일/redirect 복귀 처리
- 본인인증 complete 호출
- 인증 완료 후 `/api/v1/auth/me` 재조회
- 결과 확인 후 마이페이지/홈 이동 제공

### `LegalPage`

- 이용약관
- 개인정보처리방침
- 환불정책
- `/terms`, `/privacy`, `/refund-policy` 개별 URL을 같은 화면으로 처리

## 공통 컴포넌트 책임

- `AppHeader`: 브랜드와 제품 단계 배지, 역할 기반 주요 이동, 로그인/로그아웃, 언어 전환
- `BusinessFooter`: 사업자 정보, 약관/정책 링크, 고객지원 링크, TradingView 제작자·저작권 고지와 라이선스 원문 링크
- `MarketCandlestickChart`: Lightweight Charts lifecycle, 부족분 계산 callback, viewport anchor 복원, DOM/RAF 기반 tooltip·overlay 상호작용 처리
- `marketChartRenderer`: 활성·표시 중인 캔들·지표 series 데이터 적용, 표시 설정, 패널 배치
- `PhoneVerificationPromptModal`: 로그인 직후 본인인증 유도. `VITE_PHONE_VERIFICATION_PROMPT_ENABLED`로 제어하며 현재 기본값은 비활성화
- `ToastViewport`: 전역 토스트 표시

공통 컴포넌트는 특정 페이지의 비즈니스 흐름을 직접 알지 않는 것이 좋다. 동작은 props로 전달한다.

## 확장 방향

다음 기능이 커질 때 권장 구조:

```text
src/features
|-- identity
|   |-- identityVerificationFlow.ts
|   |-- portone.ts
|   `-- useIdentityVerificationRedirectResult.ts
|-- payment
|   |-- portone.ts
|   |-- pricingPlans.ts
|   |-- usePaymentRedirectResult.ts
|   `-- usePricingPayment.ts
`-- token
    |-- tokenApi.ts
    `-- TokenLedger.tsx
```

현재 feature 폴더에는 계정, 관리자, 인증, 커뮤니티, 홈, 본인인증, 시장 데이터, 결제, 차트 검색, 워크스페이스 도메인이 있다. 결제 화면 자체는 `src/pages/payment`에 있고, 요금제 카탈로그와 결제/구독/redirect 동작은 `src/features/payment`가 담당한다. 본인인증 redirect와 토큰 원장처럼 화면과 상태가 커지는 기능은 같은 경계로 확장한다.

페이지 내부 보조 기능이 커지면 라우트 소유권은 유지하면서 안정된 기능 로직을 `features`로 옮긴다. 현재 워크스페이스 결과 조립은 `src/pages/workspace/WorkspaceSearchResults.tsx`, 미니 차트 조회는 `src/features/market/useMarketCandlePreview.ts`, 시장 차트 컨트롤은 `src/pages/market/MarketChartControls.tsx`, 마이페이지 커뮤니티 활동은 `src/features/account/communityActivity`가 담당한다.

## 작업 전 체크리스트

- 새 화면이면 `Page`, `src/routes.ts`, `src/AppRoutes.tsx`를 갱신했는가?
- 새 API면 `src/lib/api`에 타입과 함수를 추가했는가?
- 새 스타일이면 `*.module.css`를 컴포넌트 옆에 만들었는가?
- 사용자 문구가 많아지면 i18n 파일에 추가했는가?
- 직접 URL 접속이 필요한 화면이면 배포 fallback에서 동작하는가?

## 관리자 배치 경계

`AdminBinanceBatchPage`는 기존 ADMIN 접근 제어 안에서 일일·월별 배치 화면을 조립한다. `features/admin/batch`의 훅이 요청 이력·실행·복구 task의 서버 상태를 관리하고, 입력 종류·폼·상세 펼침은 로컬 UI 상태로 유지한다. `lib/api/adminBatch.ts`는 일일·월별 생성 API와 공통 조회 API를 분리하며, `adminBatchTypes.ts`와 파서가 기간별 응답을 검증한다. 월별 진행 조회는 사용자 요청 시 시작하고 새로고침으로 갱신하며 자동 polling하지 않는다.

## 홈 랜딩 구성

`HomePage`가 업로드 히어로, `HomeLandingStory`, 사업자 푸터를 조합합니다. `src/features/home`은 소개·과거 사례·최근 차트 비교·업로드 복귀 CTA를 담당합니다. `StoryCaseCarousel`은 과거 사례와 최근 비교 카드의 공통 슬라이드 동작을 관리하며, 문구는 `src/i18n/homeStory.ts`의 한국어·영어 메시지로 분리합니다.
