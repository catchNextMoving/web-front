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
src/
  app/                   App, AppRoutes, routes, i18n assembly
  modules/{domain}/      Domain-owned pages, UI, state, API, messages
    pages/               Route screens
    components/          Domain UI
    model/               State, flows, rules
    api/                 Server contracts and adapters
    messages.ts          Korean/English messages
  shared/                Transport, translation contracts, config, generic UI
  index.css              Global foundations
  main.tsx               App entry
```

## 앱 엔트리와 라우팅
### `src/main.tsx`
React 앱을 마운트하고 `BrowserRouter`를 적용하는 진입점이다.

### `src/app/App.tsx`
앱의 최상위 조립 지점이다.

담당하는 역할:
- `useLocation()` 기반 현재 페이지 판별
- SPA `page_view` analytics 연결
- 토스트 메시지 관리
- 전역 본인인증 유도 모달 조립
- 인증/검색 feature hook과 라우트 컴포넌트 연결

### `src/app/AppRoutes.tsx`
React Router의 `<Routes>`와 `<Route>`를 정의한다. 각 route에 page 컴포넌트를 연결하고, 필요한 상위 상태와 핸들러를 props로 전달한다.

props는 역할별로 묶어서 받는다.
- `chrome`: 헤더/공통 chrome에 필요한 사용자, 언어, 로그인/로그아웃 핸들러
- `homeSearch`: 홈 업로드/검색 시작에 필요한 상태와 핸들러
- `workspace`: 워크스페이스 thread/message/search composer에 필요한 상태와 핸들러

차트 검색 랜딩 `HomePage`는 기본 경로 `/`에서 정적으로 사용한다. `/trading-journal/intro`의 `TradingJournalLandingPage`와 `AccountPage`, `IdentityVerificationRedirectPage`, `LegalPage`, `MarketChartPage`, `PricingPage`, `PaymentRedirectPage`, `WorkspacePage` 등은 `React.lazy()`와 `Suspense`로 route 단위 분리한다. 기존 `/chart-search`는 `/`로 리다이렉트한다. 두 공개 랜딩의 상단 `ProductLandingSwitch`는 글자 링크로 `/`와 `/trading-journal/intro`를 전환하고 공통 헤더의 매매일지 링크는 실제 `/trading-journal`을 유지한다.

### `src/app/routes.ts`
`Page` 타입과 실제 URL 경로 사이의 변환을 담당한다.

현재 페이지 타입은 `src/shared/types.ts`의 `Page`에 정의되어 있다.

```ts
export type Page =
  | 'account'
  | 'admin'
  | 'adminBatch'
  | 'authCallback'
  | 'community'
  | 'home'
  | 'journalLanding'
  | 'identityVerificationRedirect'
  | 'legal'
  | 'marketChart'
  | 'paymentRedirect'
  | 'pricing'
  | 'privacy'
  | 'refundPolicy'
  | 'terms'
  | 'tradingJournal'
  | 'workspace'
```

현재 경로 매핑:
- `/` -> `home`
- `/chart-search` -> `/`로 리다이렉트
- `/trading-journal/intro` -> `journalLanding`
- `/trading-journal` -> `tradingJournal`
- `/workspace` -> `workspace`
- `/account` -> `account`
- `/auth/callback` -> `authCallback`
- `/charts` -> `marketChart`
- `/identity-verification/redirect` -> `identityVerificationRedirect`
- `/payment/redirect` -> `paymentRedirect`
- `/pricing` -> `pricing`
- `/legal` -> `legal`
- `/terms` -> `terms`
- `/privacy` -> `privacy`
- `/refund-policy` -> `refundPolicy`

## 기능 흐름 훅

### `src/app/useApplicationSession.ts`
`src/app/useApplicationSession.ts`가 로그인 완료 시 인증 사용자를 `{ id, identityVerified }`로 변환해 본인인증 유도에 전달하고, 인증 완료 callback을 사용자 재조회에 연결합니다. auth는 라우트 객체나 identity를 모르고, identity도 `AuthUser`를 참조하지 않습니다. 세션 종료 뒤 도착한 인증 결과는 사용자 재조회나 성공 알림에 반영하지 않습니다. 기존 유도 기능 플래그와 사용자별 노출 정책은 유지합니다.

### `src/modules/auth/model/useAuthFlow.ts`
인증 관련 상위 흐름을 담당한다.

주요 역할:
- 앱 최초 진입 시 현재 사용자 조회
- 앱에서 받은 `isAuthCallback`에 따라 사용자를 조회하고 완료 callback 호출; `/`로 replace 이동은 앱이 결정
- 로그인 시작, 로그인 완료/실패, 로그아웃 analytics 이벤트 전송
- 서비스 회원 `userId`를 매핑한 `accountId`만 GA4 User-ID로 설정하고, 로그아웃 성공·세션 만료 시 해제한다. 개인정보로 대체하지 않으며 지연된 인증 응답이 이전 ID를 복원하지 않도록 보호한다.
- 로그아웃 API 전에 차트 검색 SSE/polling 종료 callback을 실행하고 실패 callback으로 재연결 요청

### `src/modules/identity/model/useIdentityVerificationPrompt.ts`
인증 상태와 분리된 로그인 직후 본인인증 유도 흐름을 담당한다.

주요 역할:
- 사용자가 1회 유도 모달 표시 대상인지 판별
- 사용자별 모달 닫기 상태 저장
- 최소 인증 대상의 본인인증을 실행하고 완료 callback과 toast 처리; 로그인 사용자 재조회는 앱이 연결

### `src/modules/identity/model/identityVerificationFlow.ts`
한국 다날 본인인증 시작 흐름을 담당한다.

주요 역할:
- `prepareKrIdentityVerification()` 호출
- PortOne V2 `requestIdentityVerification()` 실행
- SDK 응답의 `identityVerificationId`로 `completeKrIdentityVerification()` 호출
- 본인인증 오류 메시지 정규화

### `src/modules/identity/model/portone.ts`
PortOne 본인인증 SDK 실행과 redirect 복귀용 pending 상태를 담당한다.

주요 역할:
- `PortOne.requestIdentityVerification()` 호출
- 백엔드 prepare 응답의 `storeId`, `channelKey`, `identityVerificationId`를 SDK 요청으로 전달
- redirect 방식 복귀를 위해 `sessionStorage`에 pending `identityVerificationId` 저장
- 백엔드가 `redirectUrl`을 내려주지 않으면 `/identity-verification/redirect`를 기본 redirect URL로 사용

### `src/modules/identity/model/useIdentityVerificationRedirectResult.ts`
PortOne 다날 본인인증 redirect 복귀 결과 확인 흐름을 담당한다.

주요 역할:
- query parameter의 `code`, `message`, `identityVerificationId` 확인
- pending `identityVerificationId` 또는 query의 `identityVerificationId`로 complete 호출
- pending `sessionStorage` 상태 정리
- 완료 후 `/api/v1/auth/me` 재조회 트리거
- 처리 결과 상태와 화면 메시지 제공

### `src/modules/workspace/model/useWorkspaceSearchFlow.ts`
차트 이미지 업로드와 백엔드 chat/search 흐름을 담당한다.

주요 역할:
- 홈과 워크스페이스에서 `useChartAttachment()`를 통해 업로드 파일, 드래그 앤 드롭, 미리보기 URL, 이미지 첨부 준비 상태를 사용
- chat thread와 message 요청 상태를 워크스페이스 훅에 위임
- 검색 환경설정을 담은 `contentJson`과 이미지를 multipart 메시지로 전송
- snapshot request는 전체 교체하고 실시간 이벤트만 이전 request 상태와 부분 병합
- `assistantMessageId` 기준으로 ASSISTANT 메시지 `contentJson` 갱신
- `RUNNING` 중에도 `inputPattern`이 준비되면 입력 패턴 카드를 먼저 렌더링할 수 있도록 ASSISTANT 스냅샷을 그대로 반영
- 업로드/검색 analytics 이벤트 전송

### `src/modules/search/model/useChartSearchRealtime.ts`
선택 thread의 실시간 전송 수명주기를 담당한다.

주요 역할:
- credentialed fetch SSE 구독과 최초/재연결 `snapshot`, 실시간 `chart-search` 이벤트 처리
- 최초 연결의 429/503 machine code 구분, `Retry-After` 대기, `Last-Event-ID` 연결 인계
- SSE를 사용할 수 없거나 연결이 저하되면 PENDING/RUNNING 검색 request polling fallback
- 로그아웃 전후 실시간 연결 종료와 재개

### `src/modules/workspace/model/useWorkspaceThreads.ts`, `useWorkspaceMessages.ts`
차트 검색 실행과 분리된 워크스페이스 대화 상태를 담당한다.

주요 역할:
- thread 조회·선택·삭제·이름 변경
- 신규 thread 생성 전 개수 제한 확인
- 선택 thread message 조회·초기화와 stale response 차단

### `src/modules/search/model/useChartAttachment.ts`
차트 이미지 첨부 상태를 담당한다.

주요 역할:
- 파일 선택, 드래그 앤 드롭, 작업실 클립보드 이미지 붙여넣기를 같은 검증/미리보기 흐름으로 처리
- `image/png`, `image/jpeg`만 허용
- `maxImageFileBytes` 기준으로 8MB 초과 파일 거절
- preview object URL 생성과 해제
- 이미지 decode 준비 전 검색 제출 방지
- 파일 선택 analytics에 사용할 `fileSizeBucket()` 제공

### `src/modules/market/model/useMarketCandles.ts`
시장 차트의 candle 데이터 로딩을 담당한다.

주요 역할:
- 일반 진입에서는 선택된 `listingId`, `timeframe`, 조회 개수를 기준으로 실제 최신 candle 조회
- 카탈로그가 제공하는 월봉 `1M`·년봉 `1y`를 선택·조회하며 한국어/영어 그룹 라벨을 제공하고, API·URL·요약에서는 코드 대소문자를 보존
- 타임프레임 그룹 단위와 버튼 접근성 이름은 한국어 `초·분·시·일·주·월·년`, 영어 `s·m·h·d·w·M·y`를 사용하며 대문자 강제 변환 없이 분과 월을 구분
- 월·년봉의 미래 조회 종료 시각은 UTC 달력으로 계산하고, 추가 조회·지표 사전 조회는 경계 시각 ±1초로 기존 캔들만 제외
- 지표 사전 조회 개수가 0이면 요청을 생략하고, 짧은 월·년봉 이력도 반환 개수대로 표시; 형성 중인 봉을 포함할 수 있으며 유사 패턴 검색 지원 범위는 유지
- 검색 결과 진입에서는 query의 `startTime`, `endTime`으로 정확한 candle range 조회
- visible logical range의 부족분과 화면 밖 버퍼를 계산해 최소 180개, 최대 1,000개의 과거/미래 range를 한 번 lazy loading
- 표시 candle은 최대 5,000개로 제한하고 반대쪽에서 제거된 candle은 현재 심볼·타임프레임 전용 최대 5,000개 메모리 캐시에서 재사용
- 동일 range 중복 요청 방지
- 심볼·타임프레임 변경 시 메모리 캐시와 lazy loading 상태 초기화
- 선택 종목/타임프레임 변경 직후 이전 응답이 새 차트에 섞이지 않도록 stale response 방지

### `src/modules/market/model/useMarketCandlePreview.ts`
워크스페이스 결과 카드의 정확한 구간 candle 요청과 취소를 담당한다. 결과 컴포넌트는 반환된 상태만 표시하고 API를 직접 호출하지 않는다.

### `src/modules/market/model/marketLabels.ts`
시장 차트 UI의 자산군/상품 유형 라벨을 관리한다.

### `src/modules/payment/model/portone.ts`
PortOne 브라우저 SDK 실행과 redirect 복귀용 pending 상태를 담당한다.

주요 역할:
- 단건 결제 `PortOne.requestPayment()` 호출
- 구독 결제수단 등록 `PortOne.requestIssueBillingKey()` 호출
- PortOne 응답의 `code`를 프론트 오류로 변환
- redirect 방식 복귀를 위해 `sessionStorage`에 pending `paymentId`와 `planCode` 저장
- 백엔드가 `CURRENCY_KRW`를 반환하는 경우 SDK 요청에는 `KRW`로 정규화

### `src/modules/payment/model/pricingPlans.ts`
요금제 화면에 표시할 단건 상품과 구독 플랜 카탈로그를 담당한다.

주요 역할:
- i18n translator를 받아 한국어/영어 상품명, 설명, 정책 문구 생성
- 단건 상품 코드 `token_500`, `token_plus`, `token_max` 관리
- 구독 플랜 코드 `plus`, `plus_x2` 관리
- 페이지 컴포넌트가 상품 배열을 직접 하드코딩하지 않도록 분리

### `src/modules/payment/model/usePricingPayment.ts`
요금제 화면의 결제 시작 흐름을 담당한다.

주요 역할:
- 단건 상품 선택 후 결제 직전 필수 동의 상태 관리
- 단건 결제 prepare, PortOne 결제창 실행, confirm 호출
- 구독 prepare, PortOne 빌링키 발급창 실행, subscription start 호출
- 결제/구독 성공 후 `/api/v1/auth/me` 재조회 트리거
- 결제 처리 중인 상품 코드 관리와 toast 처리

### `src/modules/payment/model/usePaymentRedirectResult.ts`
PortOne redirect 복귀 결과 확인 흐름을 담당한다.

주요 역할:
- query parameter의 `code`, `message`, `paymentId`, `billingKey` 확인
- 단건 결제 복귀 시 confirm 호출
- 구독 빌링키 복귀 시 subscription start 호출
- pending `sessionStorage` 상태 정리
- 처리 결과 상태와 화면 메시지 제공

## 페이지 구성
### `src/modules/home/pages/HomePage.tsx`
서비스 첫 화면이다.

비회원은 `GuestChartSearchPanel`과 `useGuestChartSearch`로 최종 결과를 확인한다. `AppRoutes`의 라우트 바깥에 배치한 `GuestChartSearchProvider`가 이미지·최근 결과·진행 중 요청·제한 대기를 앱 메모리에 보관하여 페이지 왕복 시 유지하고, 새로고침 시 초기화한다. 브라우저 저장소는 사용하지 않는다. 로그인 사용자는 앱에서 전달된 기존 회원 검색 핸들러를 사용한다. 업로드 UI는 `HomeChartUpload`를 공유하며 첨부 썸네일을 누르면 검색 중에도 확대해서 볼 수 있다. 로그인 검색과 랜딩 검색은 파일 URL·문구를 인자로 받는 공용 `shared/ui/ImagePreviewDialog`를 사용한다. 확대 화면은 body portal로 렌더링해 랜딩 영역에 잘리지 않도록 한다. 입력 패턴·결과 UI는 `src/modules/search/ui.ts`를 통해 재사용한다. 차트 라이브러리가 랜딩 초기 번들에 포함되지 않도록 결과 UI는 응답 이후 지연 로딩한다.

주요 역할:
- 헤더 표시
- 반응형 히어로 문구 표시
- 차트 이미지 업로드 UI 표시
- 업로드 영역 아래에 깨끗한 차트 원본 사용 안내 표시
- 분석 시작 버튼 제공
- 사업자/푸터 정보 표시

### `src/modules/workspace/pages/WorkspacePage.tsx`
차트 분석 워크스페이스 화면이다.

주요 역할:
- 백엔드 chat thread 표시
- thread 카드에는 제목, 마지막 메시지 시각, 메시지 수만 표시하고 `lastMessagePreview`는 렌더링하지 않음
- thread `...` 메뉴에서 이름변경 모달을 열고, 메뉴 바깥 클릭 또는 `Escape`로 메뉴 닫기
- 이름변경 입력은 프론트에서 공백 정리 후 1~40자로 제한하고 성공 응답으로 좌측 목록 갱신
- composer 입력창의 `+` 버튼, 드래그 앤 드롭 또는 이미지 붙여넣기(Ctrl+V / ⌘V)로 현재 첨부 이미지 입력
- 전송 전 미리보기 우측 상단의 제거 버튼으로 현재 첨부 파일과 object URL만 정리하고 작성 중인 프롬프트 유지
- 프롬프트 입력
- 프롬프트 입력창은 최대 3줄까지 자동 확장하고 이후 내부 스크롤로 전환
- 검색 환경설정 구성
- 빈 분석 세션에 베타, 깨끗한 차트, 검색 옵션, 현재 지원 범위 안내 표시
- 검색 환경설정을 메시지 영역 높이를 줄이지 않는 composer 상단 오버레이로 표시
- chat API를 통해 이미지 필수 검색 요청 제출
- USER 메시지와 ASSISTANT 검색 상태 표시
- USER 메시지 첨부의 `originalFilename`을 요청 정보에 표시
- 진행 중인 질문에는 사용자 요청 직후 단일 로딩 표시와 단계별 문구를 유지하고 중간 입력 패턴 카드와 중복되지 않게 표시
- 완료된 질문-응답 단위 끝에 얇은 구분선 표시
- USER 메시지 첨부 이미지를 마우스로 클릭하면 원본 비율을 유지한 확대 미리보기 표시하며, Enter/Space 키로는 열지 않음
- 확대 미리보기는 닫기 버튼, 배경 클릭, `Escape` 키로 닫고 열기/닫기 후 키보드 포커스 복원
- 확대 미리보기는 현재 메시지의 첨부 ID로 조회하므로 이미지 재첨부 요청으로 첨부가 제거되면 함께 닫힘
- `useWorkspaceTimelineScroll`이 세션별 메시지 anchor·화면 내 offset·펼침 상태를 저장하고 차트 복귀 및 세션 전환 시 복원한다. 최초 방문·명시적 전송·기존 하단 탐색 상태에서는 최신 이력을 따라가며 과거 이력을 읽는 중에는 위치를 유지한다.
- `useWorkspaceSearchFlow`가 화면 전환에도 유지되는 UI 메모리 저장소를 소유한다. 세션 삭제·로그아웃 시 정리하며 새로고침 후에는 유지하지 않는다. 로딩 상태는 저장 위치를 덮어쓰지 않고 이미지 로딩·크기 변경 시 anchor를 복원한다.
- `WorkspaceSearchResults`로 ASSISTANT 검색 결과 표시

반응형 구성:
- 980px 이하에서는 `WorkspaceSessionSidebar`가 브랜드·세션 아이콘·새 분석 버튼 한 줄과 화면 너비 80%의 세션 모달을 제공한다. `useCompactWorkspace`가 화면 폭 변경을 구독하며 데스크톱에서는 기존 사이드바를 유지한다.
- 모바일 검색 설정은 입력창 안의 29px 톱니 버튼으로 열고, 빈 세션의 검색 옵션 안내는 접어서 제공한다. 빈 세션은 안내 시작 위치를 보여준다.
- 모바일 사용자 요청은 제목 아래 왼쪽에 117×98px 사진, 오른쪽에 파일명·요청·날짜를 배치한다. 상위 결과 차트는 가로 스크롤하고 680px 이하 입력 패턴은 110px 그래프와 두 열 정보로 압축한다.
- 세부 배치와 전환 기준은 `FRONTEND_STYLING_ko.md`의 작업실 반응형 배치를 따른다.

### `src/modules/workspace/components/WorkspaceSearchResults.tsx`
`chartSearchNeedsInput.ts`가 `SEARCH_NEEDS_INPUT`·`missing_chart_metadata`와 이미지 교체 코드를 판별하고, 레거시 `missingFields` alias를 여섯 표준 코드로 정규화한다. `workspaceNeedsInputPresentation.ts`는 표준 코드를 한·영 필드명과 안내로 변환한다. 서버 `message`, `errorMessage`, warning 문구와 알 수 없는 필드 원문은 표시하지 않는다. `chartSearchMessageState.ts`는 이미지 교체 시 해당 USER 이미지 첨부를 제거하고 늦은 이력 응답에도 거절 상태를 유지한다.

워크스페이스의 ASSISTANT 검색 결과 렌더링을 담당한다.

주요 역할:
- ASSISTANT 검색 상태별 렌더링 조립
- `chartSearchResponse.ts`의 `readResultSet`으로 `contentJson.resultSet` 조회
- 일반 `NEEDS_INPUT`의 구조화된 코드와 표준화된 누락 필드를 한·영 안내 및 목록으로 표시하고, 과거 데이터에 필드가 없으면 일반 안내로 대체
- `IMAGE_REPLACEMENT_REQUIRED`는 서버 문구가 없어도 한·영 재첨부 안내로 표시
- `FAILED`의 `errorCode`를 `workspaceSearchErrorPresentation.ts`에서 한·영 i18n 문구로 변환하고 백엔드 문장은 직접 표시하지 않음
- 공용 `SearchResults`가 유효한 검색 결과 중 최대 4개를 `SearchResultCard`로 표시
- 나머지 결과를 접히는 목록으로 표시
- 결과 클릭 시 `chartTarget` query params로 `/charts` 이동

차트 검색 진행 상태의 서버 간 권장 계약은 `DOCS/ko/chart-search/PROGRESSIVE_CHART_SEARCH_CONTRACT_ko.md`를 참고한다.

### `src/modules/search/components/InputPatternCard.tsx`
비회원 검색은 원본 이미지 한 장을 `image`로만 전송한다. `GuestSearchResults`는 단일 최종 응답의 `inputPattern`을 이 카드에 전달한다.
작업실의 `WorkspaceMessageTimeline.tsx`는 ASSISTANT 메시지의 `contentJson.inputPattern`이 준비되면 `RUNNING` 중에도 같은 카드를 표시한다. 완료 후에도 해당 필드가 있으면 카드를 유지한다.

주요 역할:
- 자산군, 심볼, 봉 단위, 점 개수, 상품 유형, 추출 신뢰도 표시
- `inputPattern.extractionMethod`를 카드 제목의 추출 방식 배지로 표시
- `database`, `database_with_image_tail`, `image_fallback`만 사용자 문구로 변환하고 필드가 없거나 알 수 없는 값이면 배지 생략
- 추출된 입력 패턴 points를 작은 라인 그래프로 표시
- 여러 메시지에 같은 카드가 렌더링되어도 SVG gradient id가 충돌하지 않도록 고유 id 사용

### `src/modules/search/components/SearchResultCard.tsx`
비회원 검색과 작업실에서 유사 구간 결과 카드와 작은 캔들 차트를 표시한다. candle 요청 상태는 `src/modules/market/model/useMarketCandlePreview.ts`가 담당한다.

주요 역할:
- 결과 카드 링크 구성
- 결과 preview candle 조회
- Lightweight Charts 기반 작은 캔들 차트 표시

### `src/modules/search/model/chartInputPattern.ts`
`readInputPattern`은 비회원 최종 응답과 작업실 메시지에서 입력 패턴을 읽는다. 입력 거래소가 미지정이면 `null`을 유지하며 검색 결과의 거래소로 채우지 않는다.

### `src/modules/search/model/chartSearchResponse.ts`
`readResultSet`은 응답에서 결과 목록과 `chartTarget`을 파싱한다. `chartSearchPresentation.ts`가 이 정보로 `/charts` 이동 URL을 생성한다.

### `src/modules/account/pages/AccountPage.tsx`
마이페이지 화면이다.

주요 역할:
- 로그인 필요 상태 표시
- 읽기 전용 이름/이메일과 수정 가능한 닉네임/전화번호 표시
- `PATCH /api/v1/auth/me` 성공 응답으로 전역 인증 사용자 갱신
- 커뮤니티 활동 패널 조합
- 본인인증, 보유 토큰, 결제 정보, 결제 내역의 현재 이용 불가 표시

`AccountProfileForm`은 프로필 폼 상태와 서버 오류를 담당하고, `AccountCountryCallingCodeDropdown`은 국가번호 선택과 키보드 상호작용을 담당한다. `accountPhoneNumber`는 `libphonenumber-js`를 이용해 국가별 번호를 검증하고 E.164로 정규화한다.

`src/modules/account/communityActivity/components/AccountCommunityActivity.tsx`는 작성한 글/댓글, 좋아요한 글/댓글, 스크랩한 글을 표시한다. `useAccountCommunityActivity.ts`가 탭 선택, 10개 단위 서버 페이지네이션, 재시도와 요청 상태를 담당한다. 현재 페이지 재선택은 무시한다. 댓글 항목은 `postCategory`, `postId`, 댓글 ID를 사용해 원문 댓글 위치로 연결한다.

현재 이용 불가 패널은 결제, 구독, 토큰 원장 API를 호출하지 않는다.

### `src/modules/market/pages/MarketChartPage.tsx`
시장 차트 조회 화면이다.

주요 역할:
- 백엔드에서 market catalog 조회
- catalog 선택, 차트 설정, 심볼 combobox 상호작용, 캔들 조회, 차트 표시 상태 조립
- 검색 결과 이동 query params인 `listingId`, `timeframe`, `startTime`, `endTime` 조회
- 일반 진입은 최신 N개 API, 검색 결과 진입은 정확한 시간 구간 API로 OHLCV candle 조회
- `MarketIndicatorToolbar`, `MarketChartMetrics`, `MarketCandlestickChart` 조립
- 차트 이동 시 과거/미래 candle range 추가 조회

### `src/modules/market/pages/MarketChartControls.tsx`
시장 차트 조회 화면의 컨트롤 영역을 담당한다.

주요 역할:
- 자산군, 거래소, 상품 유형 select
- 타임프레임 버튼

### `src/modules/market/model/useMarketSymbolCombobox.ts`
검색형 심볼 combobox의 필터링, 열림 상태, 키보드 이동, 활성 option 동기화를 담당한다.

### `src/modules/market/model/useMarketChartPreferences.ts`
활성 지표, 계산·표시 설정, 이동평균 설정을 저장하고 활성 계산에 필요한 동적 워밍업 개수를 제공한다.

### `src/modules/market/components/MarketIndicatorToolbar.tsx`
지표 빠른 토글, 분류별 지표 선택 패널, 설정 dialog 상호작용을 담당한다.

### `src/modules/market/components/MarketChartMetrics.tsx`
선택 listing 메타데이터와 표시 캔들을 한 번 순회해 계산한 OHLCV 요약값을 표시한다.

### `src/modules/payment/pages/PricingPage.tsx`
요금제 화면이다.

주요 역할:
- 단건 토큰 상품 안내와 결제 시작
- 월정액 구독 플랜 안내와 구독 시작
- 단건 상품 선택 후 결제 직전 토큰 유효기간, 환불 기준, 즉시 지급 안내 동의 확인
- `pricingPlans.ts`의 상품/플랜 카탈로그 렌더링
- `usePricingPayment()`를 통한 PortOne 결제창/빌링키 발급창 실행
- `usePricingPayment()`를 통한 백엔드 결제 confirm 또는 구독 start 호출
- 헤더/푸터가 포함된 독립 라우트 화면 구성

### `src/modules/payment/pages/PaymentRedirectPage.tsx`
PortOne 모바일/redirect 결제 복귀 화면이다.

주요 역할:
- `usePaymentRedirectResult()`가 제공하는 처리 상태 표시
- PortOne 실패/성공/처리 중/대기 상태 안내
- 마이페이지와 요금제 링크 제공

### `src/modules/identity/pages/IdentityVerificationRedirectPage.tsx`
PortOne 다날 본인인증 모바일/redirect 복귀 화면이다.

주요 역할:
- `useIdentityVerificationRedirectResult()`가 제공하는 처리 상태 표시
- 본인인증 실패/성공/처리 중 상태 안내
- 마이페이지와 홈 링크 제공

검색 결과 이동 URL 계약:

```text
/charts?listingId={listingId}&timeframe={timeframe}&startTime={startTime}&endTime={endTime}&highlightStartTime={highlightStartTime}&highlightEndTime={highlightEndTime}
```

현재 차트 페이지는 `listingId`, `symbol`, `timeframe`으로 초기 선택을 수행한다. 유효한 `startTime`, `endTime`이 함께 있으면 해당 정확한 구간을 첫 candle range로 조회하고, 없으면 실제로 존재하는 최신 N개 candle을 조회한다. `highlightStartTime`, `highlightEndTime`은 향후 강조 구간 overlay 용도로 URL 계약에만 보존되어 있다.

### `src/modules/market/components/MarketCandlestickChart.tsx`
시장 candle 차트 렌더링 컴포넌트다.

주요 역할:
- Lightweight Charts instance를 소유하고 언어 변경에도 instance를 유지
- visible range 변경을 구독해 실제 부족 캔들 수와 이동 방향을 lazy loading callback으로 전달
- candle prepend와 양쪽 끝 trimming 후 시간 anchor 기준으로 기존 viewport 복원
- 활성·표시 중인 지표 topology가 바뀔 때만 chart/series를 재구성하고 candle 갱신에서는 기존 series 유지
- tooltip, 강조 구간, Bollinger 배경 overlay를 DOM ref와 animation frame으로 갱신해 pointer·pan 중 React 렌더링을 제한

### `src/modules/market/components/marketChartLazyLoading.ts`, `src/modules/market/components/marketChartViewport.ts`
visible logical range의 실제 부족분·화면 밖 버퍼를 요청 개수로 변환하고, 캔들 prepend/trimming 전후의 시간 anchor로 viewport logical range를 복원한다.

### `src/modules/market/components/marketChartUpdates.ts`
드래그·터치 중 데이터 교체로 Lightweight Charts의 기준 인덱스와 드래그 시작 offset이 어긋나지 않도록 조작 및 관성 이동이 120ms 동안 멈춘 뒤 최신 대기 작업만 반영한다. viewport와 tooltip·overlay 데이터도 이 반영 시점에 맞추며, 대기 중에는 이전 표시 데이터를 기준으로 추가 조회하지 않는다. 차트 재생성·종료 시 대기 작업과 이벤트 구독을 정리한다.

### `src/modules/market/model/marketCandleCache.ts`
현재 심볼·타임프레임의 표시 창에서 제거된 캔들을 최대 5,000개까지 메모리에 보관한다. 요청 수량 전체를 캐시로 충족할 수 있을 때만 API 없이 복원하며 활성 표시 범위에 가까운 캔들을 우선 유지한다.

### `src/modules/market/components/marketChartRenderer.ts`
활성·표시 중인 캔들·지표에 대해서만 타입이 보장된 series를 생성하고 데이터와 표시 설정을 적용하며 registry 정의에 따라 패널을 배치한다. 데이터 갱신과 패널 배치를 분리하고 색상·선 굵기 설정은 계산 입력에서 제외해 불필요한 series 재생성·지표 재계산을 막는다.

## 공통 컴포넌트
### `src/modules/shell/components/AppHeader.tsx`
상단 헤더 컴포넌트다.

담당하는 역할:
- 브랜드 로고
- `VITE_PRODUCT_MODE`로 제어하는 제품 단계 배지 표시(기본값 `beta`)
- 주요 화면 이동. 요금제 링크는 관리자에게만 표시하고 차트와 작업실 링크는 일반 내비게이션에 유지한다.
- 로그인 사용자 메뉴에서 관리자에게만 관리자 페이지와 Grafana 모니터링 링크를 표시한다. Grafana는 새 탭에서 열며, 로컬 개발은 `http://localhost:3001`, 배포 환경은 GitHub Repository Variable에서 Docker build argument로 전달된 공개 설정 `VITE_GRAFANA_URL`을 사용한다. 운영 주소가 없거나 HTTP(S) URL이 아니면 링크를 표시하지 않는다.
- 모바일에서는 주요 화면 이동 메뉴를 한 줄 가로 스크롤 목록으로 표시한다.
- Google 로그인 버튼
- 로그아웃 버튼
- 언어 전환 버튼. 680px 이하에서는 `AppHeaderMobileMenu` 안에 로그인·언어·계정 액션을 배치하고, 주요 내비게이션은 브랜드 아래 둘째 줄에 유지한다. 외부 클릭·Escape·포커스 이탈·항목 실행 시 메뉴를 닫는다.

### `src/modules/identity/components/PhoneVerificationPromptModal.tsx`
회원가입/로그인 직후 본인인증을 유도하는 모달이다.

정책:
- 자동 노출은 `VITE_PHONE_VERIFICATION_PROMPT_ENABLED=true`인 배포에서만 활성화하며, 현재 기본값은 비활성화다.
- 사용자가 로그인되어 있고 `identityVerified`가 false인 경우 대상이 된다.
- 사용자별 localStorage 키로 1회 노출 여부를 기록한다.
- 닫은 사용자는 자동 모달이 다시 뜨지 않는다.
- 현재 마이페이지 본인인증 패널은 이용 불가 상태이므로 인증 시작 동작은 로그인 직후 모달에서만 제공한다.

현재 localStorage 키:

```text
catchnexttrading:phone-verification-prompt-seen:{userId}
```

백엔드가 신규가입 여부 또는 인증 유도 정책 플래그를 제공하면, localStorage 기반 판별은 서버 응답 기반 판별로 교체하는 것이 좋다.

### `src/shared/ui/ToastViewport.tsx`
전역 토스트 메시지 표시 컴포넌트다.

## API 레이어
API 호출은 `src/modules/{domain}/api` 아래에 둔다.

### `src/modules/auth/api/auth.ts`
인증과 사용자 정보 API를 담당한다.

`GET`/`PATCH /api/v1/auth/me`의 `accountTier`를 필수 `AuthUser.accountTier`로 변환하며, 필드가 없으면 `FREE`로 처리한다. 프로필 PATCH는 `nickname`, `phoneNumber`만 전송한다. 등급 표시와 구독 변경 후 갱신은 [계정 이용 등급](ACCOUNT_TIER_ko.md)을 따른다.

현재 주요 타입:
- `AuthProvider`
- `AuthUser`
- `AccountTier`
- `UpdateMyProfileInput`

현재 주요 함수:
- `getGoogleLoginUrl()`
- `getCurrentUser()`
- `updateMyProfile()`
- `logout()`

`getCurrentUser()`는 다음 백엔드 API를 호출한다.

```text
GET /api/v1/auth/me
```

### `src/modules/identity/api/identity.ts`
PortOne 다날 한국 본인인증 API를 담당한다.

현재 주요 타입:
- `KrIdentityVerificationPrepareResponse`
- `KrIdentityVerificationCompleteResponse`
- `IdentityVerificationApiError`

현재 주요 함수:
- `prepareKrIdentityVerification()`
- `completeKrIdentityVerification()`

현재 API:

```text
POST /api/v1/identity-verifications/kr/portone/prepare
POST /api/v1/identity-verifications/kr/portone/complete
```

프론트는 다날 secret이나 채널 설정값을 보관하지 않는다. 백엔드 prepare 응답의 `storeId`, `channelKey`, `identityVerificationId`를 PortOne SDK에 전달하고, complete API 결과를 받은 뒤 `/api/v1/auth/me`를 다시 조회한다.

### `src/modules/payment/api/payment.ts`
PortOne 기반 단건 결제, 구독, 환불/해지 API를 담당한다.

현재 주요 타입:
- `OneTimeProductCode`
- `SubscriptionPlanCode`
- `OneTimePaymentPrepareResponse`
- `OneTimePaymentConfirmResponse`
- `OneTimePaymentRefundResponse`
- `SubscriptionPrepareResponse`
- `SubscriptionStartResponse`
- `SubscriptionStatus`
- `PaymentHistoryItem`
- `PaymentApiError`

현재 주요 함수:
- `prepareOneTimePayment()`
- `confirmOneTimePayment()`
- `refundOneTimePayment()`
- `getPaymentHistory()`
- `getMySubscription()`
- `prepareSubscription()`
- `startSubscription()`
- `cancelSubscription()`
- `changeSubscriptionPlan()`

현재 API:

```text
POST /api/v1/payments/one-time/prepare
POST /api/v1/payments/one-time/confirm
POST /api/v1/payments/one-time/refund
GET /api/v1/payments
GET /api/v1/subscriptions/me
POST /api/v1/subscriptions/prepare
POST /api/v1/subscriptions/start
POST /api/v1/subscriptions/cancel
POST /api/v1/subscriptions/change-plan
```

단건 상품 코드는 `token_500`, `token_plus`, `token_max`이고 구독 플랜 코드는 `plus`, `plus_x2`다.

### `src/modules/workspace/api/chat.ts`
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
- `updateChatThreadTitle()`
- `chatAttachmentUrl()`

### `src/modules/market/api/marketData.ts`
`/charts` 화면의 market catalog와 candle API를 담당한다.

현재 주요 타입:
- `MarketCatalog`
- `MarketListing`
- `MarketListingStatus`
- `MarketCandle`
- `MarketCandleRequest`
- `MarketCandleResponse`
- `MarketTimeframe`

현재 주요 함수:
- `fetchMarketCatalog()`
- `fetchMarketCandles()`
- `fetchLatestMarketCandles()`

현재 API:

```text
GET /api/v1/market/catalog
GET /api/v1/market/candles?listingId={listingId}&timeframe={timeframe}&startTime={startTime}&endTime={endTime}
GET /api/v1/market/candles/latest?listingId={listingId}&timeframe={timeframe}&limit={limit}&endTime={endTime?}
```

API origin은 `VITE_API_BASE_URL`을 사용한다. 이 API 파일에는 localhost fallback을 두지 않는다.

catalog parser는 `defaultListingId`, `tradingSupported`, listing 상세 `status`를 보존한다. 거래 미지원·상장폐지 listing도 과거 차트 조회를 위해 선택 가능하며 UI에서 경고 상태만 구분하고 캔들 요청은 막지 않는다.

## 본인인증 플로우
현재 프론트엔드 기준 플로우:

1. Google 로그인 완료 후 `/auth/callback` 진입
2. `getCurrentUser()`로 현재 사용자 조회
3. `identityVerified`가 false이고 사용자별 모달 노출 기록이 없으면 본인인증 유도 모달 표시
4. 사용자가 `지금 인증하기`를 누르면 `prepareKrIdentityVerification()` 실행
5. 백엔드가 `storeId`, `channelKey`, `identityVerificationId` 반환
6. 프론트가 PortOne V2 `requestIdentityVerification()` 실행
7. 팝업/iframe 흐름에서 SDK 응답을 받으면 `completeKrIdentityVerification()` 호출
8. 모바일/redirect 흐름에서는 `/identity-verification/redirect`가 pending `identityVerificationId` 또는 query의 `identityVerificationId`로 complete 호출
9. 백엔드가 PortOne REST API로 결과를 검증
10. 신규 CI이면 무료 토큰 3개 지급
11. 프론트가 `/me`를 다시 조회해 `identityVerified`, `tokenBalance` 갱신

## 토큰과 결제 화면 정책
현재 마이페이지는 다음 정보를 표시한다.

- 기본 계정 정보
- 닉네임/전화번호 수정
- 커뮤니티 활동
- 현재 이용 불가 상태의 보유 토큰, 휴대폰 본인인증, 결제 정보, 결제 내역 패널

현재 요금제 화면은 다음 결제 시작 동작을 담당한다.

- 단건 토큰 상품 선택
- 단건 상품 선택 후 결제 직전 정책 동의 확인
- PortOne 단건 결제 요청
- 구독 플랜 선택
- PortOne 빌링키 발급 요청
- 결제/구독 성공 후 `/api/v1/auth/me` 재조회

마이페이지는 현재 결제/구독/토큰 원장 API를 호출하지 않는다. 기능을 다시 활성화할 때도 백엔드 정책에 따라 결제 거래 기록과 토큰 원장을 분리하고, 결제 내역과 토큰 사용/지급 내역을 같은 목록으로 섞지 않는다.

## i18n
문구는 소유 도메인에 두고 앱에서 전체 언어별 목록을 조립한다.

- 공통 문구와 번역 타입 계약: `src/shared/i18n/common.ts`, `src/shared/i18n/schema.ts`
- 도메인 문구: `src/modules/{domain}/messages.ts`
- 여러 문구 파일이 필요한 도메인: `src/modules/{domain}/messages/`와 공개 `messages.ts`
- 전체 문구 병합과 키 타입 등록: `src/app/i18n.ts`

새로운 사용자 노출 문구는 가능하면 i18n 메시지로 추가하고, 한국어와 영어를 함께 갱신한다.

한국어와 영어 문구를 수정할 때는 i18n 파일 인코딩을 UTF-8로 유지한다.

## 스타일
기본 스타일은 `src/index.css`에 있고, 최소 공통 유틸리티는 `src/app/App.css`에 둔다.
페이지와 컴포넌트 스타일은 소유 파일 옆의 `*.module.css`에 둔다.

현재 스타일링 방식:
- 페이지/컴포넌트 단위 CSS Modules
- 공통 focus, eyebrow 같은 최소 전역 유틸리티만 유지
- 카드 반경은 대부분 8px 이하 유지
- 홈 화면은 배경 이미지 기반 히어로 레이아웃
- 워크스페이스는 어두운 작업 화면
- 마이페이지는 프로필과 커뮤니티 활동을 스캔하기 쉬운 패널형 레이아웃

## 앞으로 정리하면 좋은 지점
- 토큰 원장 API가 확정되면 `src/modules/{domain}/api/credit.ts` 또는 `src/modules/{domain}/api/token.ts` 추가
- 실제 PortOne 다날 본인인증과 KG이니시스 환경값이 채워지면 본인인증, 단건 결제, 구독 시작, redirect 복귀, 환불, 구독 해지를 수동 QA

## 관리자 배치 운영

`src/modules/admin/pages/AdminBinanceBatchPage.tsx`는 `/admin/batch/binance`에서 ADMIN 전용 화면을 조립한다. `modules/admin/batch/model`의 훅이 조회·요청 상태를 관리하고, API 호출과 응답 검증은 `modules/admin/batch/api/adminBatch*.ts`에 둔다.

수동 실행 탭은 기존 일일 실행과 월별 누락분 복구를 제공한다. 월별 입력은 이전 UTC 월·전체 시장·개별 심볼을 기본값으로 하며, 기준봉은 서버 정책에 고정한다. 공통 요청 타입은 `periodType`으로 일일 `targetDay`와 월별 `targetMonth`를 구분한다. 월별 요청 상세에서는 요청 ID에 연결된 최신 실행과 대상 월 전체의 현재 task 상태를 확인한다. POST 중 중복 제출을 막고 결과가 불확실하면 이력을 먼저 확인하도록 안내한다.

일일 심볼 상세는 `timeline`의 기존 단계 전체 시간과 함께 Feature 준비·저장 대기·저장 및 커밋 시간을 표시한다. 선택 세부 시간이 null이거나 누락되면 `측정값 없음`으로 정규화하고 0은 유효한 측정값으로 보존한다. 묶음 트랜잭션이 공유하는 저장 및 커밋 시간은 종목별 합계로 계산하지 않는다. `GENERATING_FEATURES`의 사용자 표시명은 `벡터 생성·저장`이다.

화면 문구는 `src/modules/admin/messages/admin.ts`, `adminBatch.ts`, `adminMonthly.ts`, 표시 스타일은 기존 배치 CSS Modules에서 관리한다. 운영 계약과 상태 의미는 [배치 대시보드 문서](../admin/binance-batch-dashboard_ko.md)를 따른다.

## 홈 랜딩 사례와 정적 차트

- 01 차트에 남은 의도, 02 과거 사례, 03 무수히 많은 유사한 개형들, 04 업로드 복귀 CTA 순서입니다.
- 과거 사례는 익명 헤지펀드 운용팀의 다우지수 비교와 익명 트레이더의 비트코인 비교입니다. 실명·출처·데이터 이용 조건은 `scripts/data/home-story` 문서에 보관합니다.
- 최근 사례는 CLOUSDT와 MAGMAUSDT의 2026-05-20~2026-09-02 확정 일봉 106개씩을 표시합니다. 캔들과 거래량을 정적 SVG로 생성하며 지표 오버레이는 없습니다. 방문 시 DB를 호출하거나 실시간 갱신하지 않습니다.
- 차트 생성 코드와 원자료는 `scripts/home` 및 `scripts/data/home-story`, 표시 자산은 `public/images/home`에 있습니다. 자세한 변환 방식은 `RECENT_CASES.md`, `BITCOIN.md`, 데이터 README에 기록합니다.

## 매매일지 API 키 가이드와 연결 확인

`AppRoutes.tsx`는 `TradingJournalSetupGuidePage`를 `/trading-journal/setup-guide`에 lazy route로 등록하며 인증 없이 표시합니다. 가이드 문구는 도메인 `messages/setupGuide.ts`, 캡처와 출처는 `public/images/binance-api-guide`가 소유합니다.

`useTradingJournalOverview`는 연결 조회 결과로 요약·캘린더·포지션·심볼·원장·입출금 훅의 실행을 제어합니다. 캘린더 결과에서 선택 날짜의 에피소드 범위를 결정하고 동기화 종료 시 함께 갱신합니다. 페이지는 잠금 안내와 disabled fieldset/inert 표현을 조합합니다. 공통 `AuthControls`의 계정 액션에서는 매매일지 중복 링크를 제거하고 주요 내비게이션 링크를 유지합니다.
