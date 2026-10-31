# FRONTEND_ARCHITECTURE

이 문서는 `web-frontend`의 런타임 구조, 라우팅, 상태 위치, API 경계, 확장 규칙을 설명한다.

## 전체 구조

React + TypeScript + Vite SPA이며, 기능 중심 모듈 안에 필요한 내부 계층을 둡니다. 화면·상태·API·문구를 도메인별로 함께 찾을 수 있게 구성합니다.

```text
src/
  app/                     App, AppRoutes, routes, i18n assembly
  modules/
    account/               Profile and community activity
    admin/                 Admin pages and batch/{api,model,components}
    auth/                  Current user and login/logout flows
    community/             Boards, posts, comments, rich text
    home/                  Upload landing and historical stories
    identity/              Identity verification
    legal/                 Legal pages
    market/                Market data, indicators, chart rendering
    payment/               Pricing, payment, subscription flows
    search/                Image input, search contracts, realtime transport
    shell/                 Product header and business footer
    workspace/             Chat history and search orchestration
  shared/
    api/                   HTTP, CSRF, session-expiration signals
    config/                Runtime configuration
    i18n/                  Translation contracts and common messages
    lib/                   Analytics and generic formatting
    ui/                    Generic toast UI
    types.ts               Shared navigation/event contracts
  main.tsx                 React entry point
  index.css                Global reset and tokens

scripts/{domain}/          Domain contract and UI tests
scripts/common/            Architecture and generic UI checks
scripts/api/               HTTP/CSRF checks
```

결제는 `modules/payment/pages`, `model`, `api`, `messages.ts`에 모입니다. 큰 도메인은 하위 기능을 둘 수 있고 작은 도메인에는 불필요한 계층을 만들지 않습니다. 특정 제품을 아는 헤더·푸터는 `shell`, 제품에 독립적인 토스트·통신 기반 기능은 `shared`가 소유합니다. 차트를 여러 화면이 사용해도 시장 도메인의 소유권은 유지합니다.

## 의존성 및 공개 경계

- 앱은 공개 진입점으로 모듈을 조립합니다. 모듈은 다른 모듈의 `api.ts`, `model.ts`, `hooks.ts`, `ui.ts`, `messages.ts`만 참조합니다.
- `AppRoutes.tsx`만 개별 `pages/*Page.tsx`를 직접 가져옵니다. 기존 화면별 lazy import를 유지하고 모든 화면을 묶는 export 파일은 만들지 않습니다.
- 모듈은 app을 참조하지 않으며 shared는 app·modules를 타입으로도 참조하지 않습니다. 도메인 간 실행 의존성은 순환하지 않습니다. 내부에서는 자기 공개 진입점 대신 구현 파일을 참조합니다.
- `npm run test:architecture`가 이 경계와 import 경로를 검사하고 GitHub의 `test:ci`에 포함됩니다. 테스트는 대상 내부 구현을 직접 검증할 수 있습니다.
- 전체 언어별 문구는 `app/i18n.ts`에서 병합합니다. 이 파일이 `shared/i18n/schema.ts`의 `MessageCatalog`에 전체 키 union을 타입으로 등록하므로 shared가 앱을 가져오지 않아도 기존 번역 키 검사를 유지합니다.

## 앱 엔트리

`src/main.tsx`는 React 앱을 `#root`에 마운트하고 `BrowserRouter`로 앱을 감싼다. 앱 레벨 provider가 추가되면 이 파일 또는 `App.tsx` 위쪽에 배치한다.

현재는 전역 상태 관리 라이브러리를 사용하지 않는다. 인증과 검색처럼 여러 화면을 잇는 흐름은 `src/modules/*`의 훅으로 분리하고, `App.tsx`는 앱 조립과 전역 토스트/모달 연결에 집중한다.

## 라우팅

현재는 `react-router-dom`의 `BrowserRouter`, `Routes`, `Route`, `Link`, `NavLink`, `useLocation`, `useNavigate`를 사용한다.

라우트 정의 위치:

- `src/shared/types.ts`의 `Page`
- `src/app/routes.ts`의 `pageFromPath()`
- `src/app/routes.ts`의 `pathFromPage()`
- `src/app/AppRoutes.tsx`의 `<Routes>` 테이블

현재 주요 경로:

```text
/                      home (차트 검색 공개 랜딩)
/chart-search          /로 리다이렉트
/trading-journal       tradingJournal (실제 매매일지)
/trading-journal/intro journalLanding (매매일지 공개 랜딩)
/trading-journal/setup-guide tradingJournal (공개 API 키 발급·등록 가이드)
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

새 화면을 추가할 때는 `Page`, `src/app/routes.ts`, `src/app/AppRoutes.tsx`를 함께 수정한다. 헤더/푸터/약관 탭 같은 내부 이동은 가능한 한 React Router의 `Link` 또는 `NavLink`를 사용한다.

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
- `src/modules/auth/model/useAuthFlow.ts`: 로그인 사용자, 인증 콜백 처리, 로그아웃
- `src/modules/identity/model/useIdentityVerificationPrompt.ts`: 로그인 직후 본인인증 유도 상태와 인증 실행
- `src/modules/identity/model/identityVerificationFlow.ts`: 한국 다날 본인인증 prepare, PortOne SDK 실행, complete 처리
- `src/modules/identity/model/useIdentityVerificationRedirectResult.ts`: `/identity-verification/redirect` 복귀 결과 확인, complete, 사용자 상태 갱신
- `src/modules/search/model/useChartAttachment.ts`: 업로드 파일 검증, 미리보기 URL, 이미지 첨부 준비 상태
- `src/modules/workspace/model/useWorkspaceSearchFlow.ts`: 검색 제출 조립, 검색 환경설정, 429 대기시간·입력 보존, ASSISTANT 메시지 상태 병합
- `src/modules/search/model/useChartSearchRealtime.ts`: fetch SSE 수명주기, 429/503 연결 오류 구분과 request polling fallback
- `src/modules/workspace/model/useWorkspaceThreads.ts`: chat thread 목록·선택·삭제·개수 제한·제목 갱신
- `src/modules/workspace/model/useWorkspaceMessages.ts`: 선택 thread 메시지 조회와 요청 상태
- `src/modules/market/model/useMarketCandles.ts`: `/charts` 최신 N개 또는 지정 구간 candle 조회, 부족분 기반 과거/미래 lazy loading, 활성 심볼 캐시 조립, stale response 방지
- `src/modules/market/model/useMarketCandlePreview.ts`: 워크스페이스 검색 결과 미니 차트 candle 조회
- `src/modules/market/model/marketCandleCache.ts`: 표시 창에서 제거된 캔들의 현재 심볼·타임프레임 전용 메모리 캐시 선택·상한 관리
- `src/modules/payment/model/usePricingPayment.ts`: `/pricing` 결제 준비, PortOne SDK 호출, confirm/start, 사용자 상태 갱신
- `src/modules/payment/model/usePaymentRedirectResult.ts`: `/payment/redirect` 복귀 결과 확인, confirm/start, pending 상태 정리
- `src/modules/payment/model/subscriptionActions.ts`: 구독 시작과 사용자 정보 갱신의 공통 처리. 비활성 해지·플랜 변경 UI를 위한 갱신 함수도 준비
- `src/modules/account/pages/AccountProfileForm.tsx`: 프로필 폼과 서버 오류 상태
- `src/modules/account/communityActivity`: 마이페이지 커뮤니티 활동 표시와 조회 상태 훅

규칙:

- 여러 페이지가 함께 사용하는 흐름은 기능 단위 훅 또는 feature 모듈로 분리한다.
- 특정 화면에서만 쓰는 상태는 해당 page 컴포넌트에 둔다.
- 백엔드 응답 캐시와 재검증이 필요해지면 React Query 같은 도구 도입을 검토한다.
- 결제/본인인증처럼 흐름이 길어지는 기능은 `src/modules/{feature}`에 훅과 화면 보조 모듈을 둔다.

## API 경계

API 호출과 요청·응답 타입은 소유 도메인의 `api/`에 둡니다. `shared/api`는 HTTP·CSRF·세션 기반 기능만 담당합니다.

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

비회원 검색의 서버 상태·API는 `search`가 소유하고 랜딩 구성은 `home`이 담당한다. 공용 `search/ui.ts`의 `InputPatternCard`·`SearchResults`·하위 카드와 CSS는 회원 작업실과 비회원 랜딩이 함께 사용한다. 비회원 ID는 독립 문자열이며 회원 요청·thread·message 상태로 변환하지 않는다.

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

## 주요 컴포넌트 책임

- `AppHeader`: 브랜드와 제품 단계 배지, 역할 기반 주요 이동, 로그인/로그아웃, 언어 전환
- `BusinessFooter`: 사업자 정보, 약관/정책 링크, 고객지원 링크, TradingView 제작자·저작권 고지와 라이선스 원문 링크
- `MarketCandlestickChart`: Lightweight Charts lifecycle, 부족분 계산 callback, viewport anchor 복원, DOM/RAF 기반 tooltip·overlay 상호작용 처리
- `marketChartRenderer`: 활성·표시 중인 캔들·지표 series 데이터 적용, 표시 설정, 패널 배치
- `PhoneVerificationPromptModal`: 로그인 직후 본인인증 유도. `VITE_PHONE_VERIFICATION_PROMPT_ENABLED`로 제어하며 현재 기본값은 비활성화
- `ToastViewport`: 전역 토스트 표시

공통 컴포넌트는 특정 페이지의 비즈니스 흐름을 직접 알지 않는 것이 좋다. 동작은 props로 전달한다.

## 확장 방향

새 기능은 먼저 소유 도메인을 정하고 해당 모듈에 추가합니다. 실제 외부 소비자가 생긴 항목만 공개 진입점에 명시적으로 export합니다. 사용처가 늘었다는 이유로 도메인 코드를 shared로 옮기지 않습니다.

워크스페이스의 `useWorkspaceSearchFlow`가 스레드·메시지·검색 제출·페이지 활성화·로그아웃을 조립합니다. search의 `useChartSearchRealtime`는 `enabled`를 받아 통신을 관리하며, 요청 polling은 같은 모듈의 `api/chartSearch.ts`를 사용합니다. chat 메시지와 검색 상태의 병합은 workspace의 `chartSearchMessageState.ts`에 있습니다. 앱에서 흐름 훅을 계속 유지하므로 홈 업로드와 작업실 전환 사이의 상태 수명은 바뀌지 않습니다.

`WorkspacePage`는 `WorkspaceSearchPreferences`, `WorkspaceThreadList`, `WorkspaceMessageTimeline`을 조립합니다. 커뮤니티 상세의 조회·중복 요청 병합·댓글/반응/삭제는 `useCommunityPostDetail`이 맡고 페이지에는 라우트·포커스·모달·렌더링이 남습니다.

`src/app/useApplicationSession.ts`가 로그인 완료 시 인증 사용자를 `{ id, identityVerified }`로 변환해 본인인증 유도에 전달하고, 인증 완료 callback을 사용자 재조회에 연결합니다. auth는 라우트 객체나 identity를 모르고, identity도 `AuthUser`를 참조하지 않습니다. 세션 종료 뒤 도착한 인증 결과는 사용자 재조회나 성공 알림에 반영하지 않습니다. 기존 유도 기능 플래그와 사용자별 노출 정책은 유지합니다.

공통 요청 제한시간·호출자 취소·401 세션 만료 알림·오류 본문 해석은 `shared/api/request.ts`에 두고, `ChatApiError`와 `ChartSearchApiError`는 각 도메인이 소유합니다. 검색 상태 갱신 타입은 search의 순수 model 파일에서 제공하고, 작업실 상태 타입과 작업실 전용 실패 문구 해석은 workspace가 소유합니다.

번역 키의 전체 등록은 앱 조립 책임으로 유지합니다. 도메인이 문구를 소유하고 앱이 모으며, shared의 `Translator` 계약은 앱을 import하지 않습니다.

## 작업 전 체크리스트

- 새 화면이면 `Page`, `src/app/routes.ts`, `src/app/AppRoutes.tsx`를 갱신했는가?
- 새 API면 `src/modules/{domain}/api`에 타입과 함수를 추가했는가?
- 새 스타일이면 `*.module.css`를 컴포넌트 옆에 만들었는가?
- 사용자 문구가 많아지면 i18n 파일에 추가했는가?
- 직접 URL 접속이 필요한 화면이면 배포 fallback에서 동작하는가?

## 관리자 배치 경계

`AdminBinanceBatchPage`는 기존 ADMIN 접근 제어 안에서 일일·월별 배치 화면을 조립한다. `modules/admin/batch`의 훅이 요청 이력·실행·복구 task의 서버 상태를 관리하고, 입력 종류·폼·상세 펼침은 로컬 UI 상태로 유지한다. `modules/admin/batch/api/adminBatch.ts`는 일일·월별 생성 API와 공통 조회 API를 분리하며, `adminBatchTypes.ts`와 파서가 기간별 응답을 검증한다. 월별 진행 조회는 사용자 요청 시 시작하고 새로고침으로 갱신하며 자동 polling하지 않는다.

## 홈 랜딩 구성

공개 메인(`/`)은 차트 검색 `HomePage`이며 업로드 히어로, `HomeLandingStory`, 사업자 푸터를 조합합니다. `TradingJournalLandingPage`는 `/trading-journal/intro`에서 제공하고 기존 `/chart-search`는 `/`로 이동합니다. 두 랜딩은 글자 링크 형태의 `ProductLandingSwitch`로 전환하며 공통 헤더의 매매일지 링크는 실제 `/trading-journal`로 이동합니다. `src/modules/home`은 차트 검색 소개·과거 사례·최근 차트 비교·업로드 복귀 CTA를 담당합니다. `StoryCaseCarousel`은 과거 사례와 최근 비교 카드의 공통 슬라이드 동작을 관리하며, 문구는 `src/modules/home/messages/homeStory.ts`의 한국어·영어 메시지로 분리합니다. 매매일지 소개의 자금 차트·달력과 Binance 실제 1시간봉을 사용한 가상 거래 복기 UI는 `src/modules/trading-journal`이 소유합니다.

관리자 모듈은 한국어 키 사전 한 벌만 관리한다. 기존 및 향후 관리자 화면에는 영어 번역과 다국어 설계가 필요하지 않다. 앱은 Translator 키 호환을 위해 같은 사전을 두 locale에 등록하고, 관리자 경로에 한국어 헤더·푸터를 공급하며 언어 전환을 숨긴다. 일반 제품 화면의 언어 설정은 유지한다. [관리자 화면 언어 정책](../admin/admin-ui-policy_ko.md)을 참고한다.
