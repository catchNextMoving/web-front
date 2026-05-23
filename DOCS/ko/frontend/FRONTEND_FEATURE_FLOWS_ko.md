# FRONTEND_FEATURE_FLOWS

이 문서는 현재 프론트엔드의 주요 사용자 플로우와 관련 코드 위치를 정리한다.

## Google 로그인

관련 파일:

- `src/App.tsx`
- `src/components/AppHeader.tsx`
- `src/features/auth/useAuthFlow.ts`
- `src/lib/api/auth.ts`

흐름:

1. 사용자가 헤더의 Google 로그인 버튼 클릭
2. `useAuthFlow()`의 `handleGoogleLogin()` 실행
3. `getGoogleLoginUrl()`이 백엔드 OAuth2 엔드포인트를 반환
4. 브라우저가 `/oauth2/authorization/google`로 이동
5. 백엔드 OAuth 처리 후 `/auth/callback`으로 돌아옴

현재 로그인 URL:

```text
{VITE_API_BASE_URL}/oauth2/authorization/google
```

## 인증 콜백

관련 파일:

- `src/App.tsx`
- `src/AppRoutes.tsx`
- `src/features/auth/useAuthFlow.ts`
- `src/lib/api/auth.ts`

흐름:

1. `/auth/callback` 경로 진입
2. React Router가 `/auth/callback` route를 렌더링
3. `useAuthFlow()`가 현재 route를 `authCallback`으로 판별하고 `getCurrentUser()` 호출
4. 사용자 조회 성공 시 `authUser` 갱신
5. 본인인증 대상이면 `PhoneVerificationPromptModal` 표시
6. `useNavigate('/', { replace: true })`로 URL을 `/`로 교체하고 home으로 이동

실패 시:

- 로그인 실패 toast 표시
- home으로 이동

## 현재 사용자 조회

관련 파일:

- `src/lib/api/auth.ts`

API:

```text
GET /api/v1/auth/me
```

응답은 `AuthMeResponse`에서 `AuthUser`로 변환된다.

화면에서 주로 사용하는 필드:

- `id`
- `email`
- `name`
- `identityVerified`
- `tokenBalance`
- `status`

## 로그아웃

관련 파일:

- `src/features/auth/useAuthFlow.ts`
- `src/lib/api/auth.ts`

API:

```text
POST /api/v1/auth/logout
```

성공 시:

- `authUser`를 `null`로 변경
- 본인인증 유도 모달 닫기

## 본인인증 유도 모달

관련 파일:

- `src/features/auth/useAuthFlow.ts`
- `src/components/PhoneVerificationPromptModal.tsx`
- `src/lib/api/auth.ts`

노출 조건:

- 로그인된 사용자
- `identityVerified`가 false
- 사용자별 localStorage 노출 기록이 없음

localStorage 키:

```text
catchnexttrading:phone-verification-prompt-seen:{userId}
```

현재 인증 시작 API:

```text
POST /api/v1/auth/phone-verification/start
```

향후 PortOne 최종 흐름:

```text
prepare API -> PortOne SDK -> complete API -> /me 재조회
```

자세한 구현 TODO는 `DOCS/ko/payment/PORTONE_INTEGRATION_TODO_ko.md`를 본다.

## 차트 업로드와 검색

관련 파일:

- `src/pages/HomePage.tsx`
- `src/pages/WorkspacePage.tsx`
- `src/features/search/useChartSearchFlow.ts`
- `src/lib/api/search.ts`

흐름:

1. 사용자가 홈에서 이미지 선택 또는 드래그 앤 드롭
2. `useChartSearchFlow()`가 파일과 미리보기 URL 저장
3. 사용자가 분석 시작
4. `/workspace`로 이동
5. `useChartSearchFlow()`의 `runSearch()`가 `searchSimilarChartPatterns()` 호출
6. 응답을 `response`, `selectedResultId`, `searchHistory`에 저장
7. 워크스페이스가 요약, 결과 목록, 선택 상세를 렌더링

업로드 허용 타입:

```ts
image/png
image/jpeg
image/webp
```

## 워크스페이스 결과 선택

관련 파일:

- `src/pages/WorkspacePage.tsx`
- `src/components/Summary.tsx`

흐름:

1. 검색 성공 후 `response.results` 목록 표시
2. 첫 번째 결과를 기본 선택
3. 사용자가 결과를 클릭하면 `selectedResultId` 변경
4. 선택 상세 영역에 forward return, max drawdown, direction, notes 표시

## 시장 차트 조회

관련 파일:

- `src/pages/MarketChartPage.tsx`
- `src/components/MarketCandlestickChart.tsx`
- `src/lib/api/marketData.ts`

경로:

```text
/charts
```

흐름:

1. 사용자가 헤더의 차트 메뉴 또는 `/charts`로 진입
2. `fetchMarketCatalog()`로 지원 자산군/거래소/상품 유형/심볼 catalog 조회
3. 사용자가 자산군, 거래소, 상품 유형, 심볼, 타임프레임, 조회 개수를 선택
4. `fetchMarketCandles()`로 OHLCV 캔들 데이터 조회
5. Lightweight Charts로 캔들, 거래량, 20 이동평균 표시

현재는 백엔드 market data API를 호출한다. 백엔드 연동 세부 내용은 `DOCS/ko/market-data/MARKET_DATA_BACKEND_INTEGRATION_ko.md`를 본다.

## 마이페이지

관련 파일:

- `src/pages/AccountPage.tsx`
- `src/lib/api/auth.ts`

로그아웃 상태:

- 로그인 필요 안내
- Google 로그인 버튼

로그인 상태:

- 사용자 이름/이메일/상태
- 본인인증 상태
- 보유 토큰
- 결제 정보 placeholder
- 토큰 사용 내역 placeholder

결제/토큰 API가 확정되면 AccountPage를 중심으로 상품 선택, 결제 내역, 토큰 원장을 연결한다.

## 약관 및 정책 페이지

관련 파일:

- `src/pages/LegalPage.tsx`
- `src/components/BusinessFooter.tsx`
- `src/AppRoutes.tsx`

경로:

```text
/legal
/terms
/privacy
/refund-policy
```

구조:

- 하나의 `LegalPage`가 여러 URL을 처리
- `/terms`는 이용약관 탭
- `/privacy`는 개인정보처리방침 탭
- `/refund-policy`는 환불정책 탭

PG 심사와 사용자 접근성을 위해 개별 URL을 유지한다.

## 토스트

관련 파일:

- `src/App.tsx`
- `src/components/ToastViewport.tsx`

사용 방식:

- `showToast(message, tone)`
- tone: `info`, `success`, `error`
- 3.8초 후 자동 닫힘
- 클릭하면 즉시 닫힘

## 분석 이벤트

관련 파일:

- `index.html`
- `src/lib/analytics.ts`
- `src/App.tsx`
- `src/features/auth/useAuthFlow.ts`
- `src/features/search/useChartSearchFlow.ts`
- `DOCS/ko/ga/ANALYTICS_SETUP_ko.md`

현재 GTM 기반으로 `page_view`, 로그인, 로그아웃, 차트 이미지 선택, 검색 시작/성공/실패, 본인인증 시작 이벤트를 전송한다.

GA4 Measurement ID는 프론트 코드가 아니라 GTM 콘솔에서 관리한다.

상세 이벤트 명세, 정책, 진행 상태, TODO는 `DOCS/ko/ga/ANALYTICS_SETUP_ko.md`를 본다.

## 다음 기능 추가 시 확인할 것

- 새 기능이 여러 화면을 건드리면 플로우 문서에 추가한다.
- 새 API가 생기면 API 계약 문서에도 추가한다.
- 사용자에게 보이는 정책/결제/본인인증 흐름은 PG 심사 문서와도 맞춰야 한다.
