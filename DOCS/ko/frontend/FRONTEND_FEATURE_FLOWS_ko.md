# FRONTEND_FEATURE_FLOWS

이 문서는 현재 프론트엔드의 주요 사용자 플로우와 관련 코드 위치를 정리한다.

## Google 로그인

관련 파일:

- `src/app/App.tsx`
- `src/modules/shell/components/AppHeader.tsx`
- `src/app/useApplicationSession.ts`
- `src/modules/auth/model/useAuthFlow.ts`
- `src/modules/auth/api/auth.ts`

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

- `src/app/App.tsx`
- `src/app/AppRoutes.tsx`
- `src/app/useApplicationSession.ts`
- `src/modules/auth/model/useAuthFlow.ts`
- `src/modules/auth/api/auth.ts`

흐름:

1. `/auth/callback` 경로 진입
2. React Router가 `/auth/callback` route를 렌더링
3. 앱이 현재 route를 `authCallback`으로 판별해 `isAuthCallback`을 전달하고, `useAuthFlow()`가 `getCurrentUser()` 호출
4. 사용자 조회 성공 시 `authUser` 갱신
5. `VITE_PHONE_VERIFICATION_PROMPT_ENABLED=true`이고 본인인증 대상이면 `PhoneVerificationPromptModal` 표시. 현재 기본값은 비활성화
6. `useNavigate('/', { replace: true })`로 URL을 `/`로 교체하고 home으로 이동

실패 시:

- 로그인 실패 toast 표시
- home으로 이동

## 현재 사용자 조회

관련 파일:

- `src/modules/auth/api/auth.ts`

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

- `src/app/useApplicationSession.ts`
- `src/modules/auth/model/useAuthFlow.ts`
- `src/modules/auth/api/auth.ts`

API:

```text
POST /api/v1/auth/logout
```

호출 순서:

1. 차트 검색 fetch SSE를 AbortController로 동기 종료하고 polling interval 정리
2. 백엔드 로그아웃 API 호출
3. 성공하면 인증 상태 정리
4. 실패하면 로그인 상태를 유지하고 선택 thread의 SSE 재연결

성공 시:

- `authUser`를 `null`로 변경
- 본인인증 유도 모달 닫기

## 본인인증 유도 모달

`src/app/useApplicationSession.ts`가 로그인 완료 시 인증 사용자를 `{ id, identityVerified }`로 변환해 본인인증 유도에 전달하고, 인증 완료 callback을 사용자 재조회에 연결합니다. auth는 라우트 객체나 identity를 모르고, identity도 `AuthUser`를 참조하지 않습니다. 세션 종료 뒤 도착한 인증 결과는 사용자 재조회나 성공 알림에 반영하지 않습니다. 기존 유도 기능 플래그와 사용자별 노출 정책은 유지합니다.

관련 파일:

- `src/app/useApplicationSession.ts`
- `src/modules/auth/model/useAuthFlow.ts`
- `src/modules/identity/model/useIdentityVerificationPrompt.ts`
- `src/modules/identity/model/identityVerificationFlow.ts`
- `src/modules/identity/model/portone.ts`
- `src/modules/identity/model/useIdentityVerificationRedirectResult.ts`
- `src/modules/identity/components/PhoneVerificationPromptModal.tsx`
- `src/modules/identity/pages/IdentityVerificationRedirectPage.tsx`
- `src/modules/auth/api/auth.ts`
- `src/modules/identity/api/identity.ts`

노출 조건:

- `VITE_PHONE_VERIFICATION_PROMPT_ENABLED`가 `true`
- 로그인된 사용자
- `identityVerified`가 false
- 사용자별 localStorage 노출 기록이 없음

localStorage 키:

```text
catchnexttrading:phone-verification-prompt-seen:{userId}
```

현재 인증 API:

```text
POST /api/v1/identity-verifications/kr/portone/prepare
POST /api/v1/identity-verifications/kr/portone/complete
```

현재 다날/PortOne 본인인증 흐름:

```text
prepare API -> PortOne requestIdentityVerification -> complete API -> /me 재조회
```

모바일/redirect 흐름에서는 `/identity-verification/redirect`가 pending `identityVerificationId` 또는 query의 `identityVerificationId`로 complete API를 호출한다.

## 차트 업로드와 검색

### 비회원 랜딩 검색

`HomePage`는 비회원에게 `GuestChartSearchPanel`을 표시한다. `useGuestChartSearch`는 기존 `useChartAttachment`로 이미지 한 장을 준비하고, 제출 시 `GET /api/v1/public/chart-search/session` 다음 `POST /api/v1/public/chart-search`를 호출한다. 두 요청은 쿠키를 포함하고 POST는 기존 CSRF 헤더를 사용한다. POST 대기는 `max(150초, timeoutSeconds + 30초)`이며 자동 재전송하지 않는다.

검색 중에는 로딩 문구와 회전 표시를 보여 주고, 이미지 제거·파일 선택·드롭·중복 검색을 막는다. 이미지 드래그 시 업로드 영역 테두리를 강조한다. 첨부한 썸네일은 클릭 또는 Enter/Space로 원본 비율의 확대 미리보기를 열며, 검색 중에도 볼 수 있다. 파일 선택 영역과 확대 버튼을 분리하여 미리보기 클릭이 파일 교체를 열지 않게 한다. 확대 화면은 닫기 버튼·배경 클릭·Esc로 닫고, 열린 동안 스크롤과 키보드 초점을 제한한 뒤 닫으면 기존 초점으로 돌아간다. SSE·polling·이어하기는 사용하지 않는다. `SUCCEEDED`는 검색 모듈의 공용 `InputPatternCard`·`SearchResults`로 표시하고 기존 공개 `/api/v1/market/**`와 `/charts`를 사용한다. `NOT_FOUND`는 다른 이미지로 재검색하도록, `NEEDS_INPUT`은 종목·봉 단위·가격 축·캔들이 명확한 이미지로 교체하도록 안내한다. 한도/동시 실행/용량 오류는 `Retry-After` 또는 `details.retryAfterSeconds` 동안 재제출을 막는다. 결과·파일·제한 대기 상태는 라우트 바깥의 `GuestChartSearchProvider`가 앱 메모리에 유지한다. 같은 탭에서 다른 페이지로 이동했다가 돌아오면 업로드 이미지와 최근 검색 결과를 다시 표시하며, 진행 중인 요청도 한 번만 계속 기다린다. 이미지 제거·교체 시 기존 결과를 비우고, 새로고침이나 앱 종료 시 상태를 초기화한다. 검색 이력 목록·브라우저 저장소·복원 API는 사용하지 않는다. 로그인 사용자의 기존 작업실 검색은 아래 흐름을 유지한다.

관련 파일:

- `src/modules/home/pages/HomePage.tsx`
- `src/modules/workspace/pages/WorkspacePage.tsx`
- `src/modules/search/model/useChartAttachment.ts`
- `src/modules/workspace/model/useWorkspaceSearchFlow.ts`
- `src/modules/search/model/useChartSearchRealtime.ts`
- `src/modules/workspace/model/useWorkspaceThreads.ts`
- `src/modules/workspace/model/useWorkspaceMessages.ts`
- `src/shared/types.ts`
- `src/modules/workspace/api/chat.ts`
- `src/modules/market/api/marketData.ts`

흐름:

1. 사용자가 홈에서 이미지를 선택/드래그 앤 드롭하거나, 워크스페이스 composer의 `+` 버튼/입력창 드롭/클립보드 붙여넣기로 이미지 첨부
2. `useChartAttachment()`가 파일 타입과 용량을 검증하고 미리보기 URL을 생성
3. 이미지 첨부 준비가 끝날 때까지 전송을 비활성화
4. 사용자가 분석 시작. 이미지는 필수이고 자연어 프롬프트는 optional
5. `/workspace`로 이동
6. `submitMessage()`가 `POST /api/v1/chat/threads` 또는 `POST /api/v1/chat/threads/{threadId}/messages`로 `multipart/form-data` 전송
7. `contentJson`에는 `resultLimit`과 `searchPreferences`를 담음
8. 백엔드는 USER 메시지 저장, 비동기 차트 검색 요청 생성 후 빠르게 응답
9. 워크스페이스는 메시지를 다시 조회하고 `GET /api/v1/chart-search/stream?threadId={threadId}`를 `credentials: 'include'`인 fetch 응답 스트림으로 구독
10. 최초 연결과 재연결의 `snapshot`은 `requestId` 기준으로 전체 교체하고, `chart-search` 실시간 이벤트만 이전 상태와 부분 병합
11. 각 상태의 `assistantMessageId`로 기존 ASSISTANT 메시지를 찾아 `assistantContentJson`을 반영
12. SSE를 사용할 수 없거나 연결 에러가 나면 PENDING/RUNNING 요청에 대해 `GET /api/v1/chart-search/requests/{requestId}` polling fallback 사용
13. 정상 snapshot을 받으면 polling fallback을 해제한다. 연결 오류는 HTTP code로 4개 연결 초과와 Redis 장애를 구분해 안내하고, `Retry-After` 뒤 `Last-Event-ID`로 재연결한다.
14. `RUNNING` 중에도 `contentJson.inputPattern`이 있으면 검색에 사용된 입력 패턴 카드를 먼저 렌더링
15. 검색이 `SUCCEEDED`가 되면 같은 ASSISTANT 메시지의 `contentJson.inputPattern`과 `contentJson.resultSet`을 함께 렌더링
16. 처음 연 세션과 명시적 검색 전송은 최신 이력으로 이동한다. 과거 이력을 읽는 중에는 결과 갱신으로 맨 아래에 이동하지 않으며, 차트에서 뒤로 가거나 다른 세션에서 돌아오면 세션별로 보던 이력 위치와 입력 패턴·추가 결과의 펼침 상태를 복원한다.

검색 접수가 `429 ACCOUNT_SEARCH_RATE_LIMIT_EXCEEDED`로 거절되면 문구와 이미지를 유지하고
`details.retryAfterSeconds` 카운트다운을 표시한다. 남은 시간이 끝날 때까지 즉시 재전송을 막고
검색 요청을 자동 재시도하지 않는다.

이력 위치는 프론트 메모리에만 저장한다. 페이지 새로고침·로그아웃 시 초기화하고 세션 삭제 시 해당 기록을 제거한다. 로딩 화면은 저장 위치를 덮어쓰지 않으며 이미지 로딩 등으로 높이가 달라지면 보던 메시지와 화면 내 offset을 기준으로 복원한다. 백엔드 API 변경은 없다.

차트 검색 진행 상태와 메인 서버/검색 서버 간 권장 계약은 `DOCS/ko/chart-search/PROGRESSIVE_CHART_SEARCH_CONTRACT_ko.md`를 기준으로 본다. 단, 해당 문서는 구현 기준안이며 서버 구현자는 더 나은 구조가 있으면 비판적으로 검토하고 대안을 제시할 수 있다.

작업실 입력 영역의 `paste` 이벤트에서 첫 번째 클립보드 이미지 파일을 첨부한다. PNG/JPEG와 최대 8MB 제한, 기존 이미지 교체 및 미리보기 해제를 기존 업로드 흐름과 공유한다. 이미지가 없으면 기본 붙여넣기를 막지 않으므로 일반 텍스트와 링크는 그대로 입력된다. 클립보드를 상시 읽거나 별도 권한을 요청하지 않으며, HTML 이미지 URL을 내려받지 않는다. 붙여넣기만으로 검색을 전송하지 않고 사용자가 보내기를 누르면 기존 multipart 이미지 API를 사용한다. 전송 전 미리보기 우측 상단의 제거 버튼을 누르면 첨부 파일과 미리보기 URL만 정리하고 작성 중인 프롬프트는 유지한다. 이 작업은 로컬 첨부 상태만 변경하므로 백엔드 API를 호출하지 않는다.

워크스페이스 composer 입력창은 1줄에서 시작해 최대 3줄까지 자동 확장하고, 4번째 줄부터는 입력창 내부 스크롤로 표시한다.

워크스페이스 좌측 thread 목록은 `GET /api/v1/chat/threads` 응답 순서를 유지한다. 카드에는 제목, 마지막 메시지 시각, 메시지 수를 표시하고 `lastMessagePreview`는 표시하지 않는다. `...` 메뉴의 이름변경은 프론트에서 공백 정리 후 1~40자로 검증한 뒤 `PATCH /api/v1/chat/threads/{threadId}`를 호출하며, 성공 응답으로 해당 thread를 교체한다. 메뉴는 바깥 클릭 또는 `Escape`로 닫힌다.

USER 메시지의 첨부 이미지는 `attachments[].contentUrl`로 렌더링하고 요청 정보에는 값이 있는 `attachments[].originalFilename`을 표시한다.

현재 검색 환경설정 payload:

```json
{
  "resultLimit": 10,
  "searchPreferences": {
    "timeframeMode": "EXACT_TIMEFRAME",
    "symbolMode": "ANY_SYMBOL",
    "assetScope": "SAME_ASSET_CLASS",
    "instrumentTypeScope": "SAME_INSTRUMENT_TYPE"
  }
}
```

업로드 허용 타입:

```ts
image/png
image/jpeg
```

업로드 용량 제한:

```ts
8MB
```

일반 `NEEDS_INPUT`은 `SEARCH_NEEDS_INPUT`과 `missing_chart_metadata` warning을 기준으로 판별하고, 여섯 표준 `missingFields`를 현재 언어의 필드명 목록으로 표시한다. SSE, polling·재접속 snapshot, 대화 이력은 같은 `contentJson` 렌더링 경로를 사용한다. 레거시 camelCase·`interval`·날짜 범위 alias는 입력 경계에서 표준 코드로 정규화하며, 알 수 없는 필드와 서버 `message`/`errorMessage`/warning 문구는 표시하지 않는다.

`NEEDS_INPUT` + `IMAGE_REPLACEMENT_REQUIRED`가 오면 서버 문구가 없어도 이미지 분석 단계의 검색 대기와 해당 요청의 폴링을 종료하고 한·영 재첨부 안내를 표시한다. 실시간·폴링·재접속 응답의 `userMessageId`로 거절된 이미지와 열린 확대 미리보기를 제거한다. 업로드용 로컬 미리보기는 전송 성공 시 해제된다. 서버가 새로고침 후 이력에서도 첨부를 제외하며, 알려진 거절 상태는 늦은 이력 응답에도 다시 적용한다. 사용자는 새 이미지를 기존 업로드 흐름으로 전송해 새 검색을 시작한다. 일반 `SEARCH_NEEDS_INPUT`은 원래 이미지를 유지한다.

계정 이용 등급의 응답 호환, 표시, 구독 변경 후 사용자 정보 갱신은 [계정 이용 등급](ACCOUNT_TIER_ko.md)을 따른다. 등급은 검색 요청에 포함하지 않는다.

## 워크스페이스 결과 선택

관련 파일:

- `src/modules/workspace/pages/WorkspacePage.tsx`
- `src/modules/workspace/components/WorkspaceSearchResults.tsx`
- `src/modules/workspace/api/chat.ts`
- `src/modules/market/api/marketData.ts`

흐름:

1. `USER` 메시지는 사용자 요청으로 렌더링
2. `ASSISTANT` 메시지는 백엔드 검색 응답으로 렌더링
3. `RUNNING` ASSISTANT 메시지는 사용자 요청 바로 다음에 단일 로딩 표시와 단계별 문구를 유지하며, `inputPattern`이 준비되면 문구를 유사 구간 검색 상태로 바꾸고 중복 로딩 카드 없이 그 아래에 입력 패턴 카드를 표시
4. SSE `chart-search` 이벤트는 기존 ASSISTANT 메시지의 `contentJson`을 `assistantContentJson`으로 교체
5. `NEEDS_INPUT` ASSISTANT 메시지는 구조화된 코드와 표준화된 `missingFields`만 사용해 한·영 안내를 표시
6. `FAILED` ASSISTANT 메시지는 `errorCode`를 현재 언어의 i18n 문구로 변환하고, `NOT_FOUND`와 함께 `inputPattern`이 있으면 카드를 유지
7. `SUCCEEDED` ASSISTANT 메시지는 `message.contentJson.inputPattern`과 `message.contentJson.resultSet`에서 입력 패턴과 결과를 조회
8. 프론트는 유효한 결과 중 최대 4개를 작은 차트 카드로 표시
8. 나머지 결과는 접히는 텍스트 목록으로 표시
9. ASSISTANT 응답이 완료되면 얇은 구분선을 표시해 질문-응답 단위를 구분
10. 카드 또는 텍스트 결과 클릭 시 result `chartTarget` query params로 `/charts` 이동

## 시장 차트 조회

관련 파일:

- `src/modules/market/pages/MarketChartPage.tsx`
- `src/modules/market/pages/MarketChartControls.tsx`
- `src/modules/market/model/useMarketCandles.ts`
- `src/modules/market/model/marketCandleCache.ts`
- `src/modules/market/components/MarketCandlestickChart.tsx`
- `src/modules/market/api/marketData.ts`

경로:

```text
/charts
```

검색 결과 딥링크:

```text
/charts?listingId={listingId}&timeframe={timeframe}&startTime={startTime}&endTime={endTime}&highlightStartTime={highlightStartTime}&highlightEndTime={highlightEndTime}
```

흐름:

1. 사용자가 헤더의 차트 메뉴 또는 `/charts`로 진입
2. `fetchMarketCatalog()`로 자산군/거래소/상품 유형/심볼/타임프레임, 서버 기본 listing, 각 listing의 거래 상태 조회
3. URL `listingId`, 서버 `defaultListingId`, catalog 첫 심볼 순서로 초기 listing 선택
4. query params에 지원되는 `timeframe`이 있으면 해당 타임프레임 선택
5. query params에 유효한 `startTime`, `endTime`이 있으면 `fetchMarketCandles()`로 해당 정확한 구간을 조회
6. 사용자는 이후에도 자산군, 거래소, 상품 유형, 심볼, 타임프레임을 직접 변경 가능
7. 정확한 구간 query가 없는 일반 진입은 `fetchLatestMarketCandles()`로 선택된 `listingId`, `timeframe`의 실제 최신 OHLCV 캔들을 조회 개수만큼 조회
8. Lightweight Charts로 캔들 및 선택한 오버레이·하단 패널 지표 표시
   - 화면 크기와 관계없이 가격·거래량 축을 차트 위에 겹쳐 표시하고 눈금을 오른쪽 끝에 맞춘다. 거래량 막대는 하단 기준선에 붙인다.
   - 모바일·터치 장치에서도 우측 가격축을 위아래로 드래그해 세로 배율을 조절할 수 있다. 차트 본문의 세로 드래그는 페이지 스크롤에 양보하고 시간축 드래그와 패널 크기 조절은 비활성화하며, 핀치 확대·축소는 유지한다.
9. 차트를 과거/미래 끝에 가깝게 이동하면 visible logical range의 부족분과 화면 밖 버퍼를 계산해 최대 1,000개를 한 번 조회하고 기존 candle 목록에 병합
   - 드래그·터치 중 도착한 데이터는 조작과 관성 이동이 120ms 동안 멈춘 후 차트에 반영한다. 응답 도착 시점이 아닌 반영 시점의 화면 위치를 보존하고, 반영 대기 중 추가 조회를 억제한다.
10. 표시 창은 최대 5,000개를 유지하고 반대쪽에서 밀려난 캔들은 현재 심볼·타임프레임 전용 5,000개 메모리 캐시에 저장해 역방향 이동에서 우선 복원
11. 거래 미지원·상장폐지 심볼도 과거 차트 조회를 위해 선택할 수 있고 심볼 목록과 가격 요약 영역에는 경고 스타일 표시

카탈로그에 월봉 `1M`·년봉 `1y`가 있으면 선택·조회할 수 있다. 타임프레임 단위는 한국어 `초·분·시·일·주·월·년`, 영어 `s·m·h·d·w·M·y`로 표시하며 조회 코드는 그대로 유지한다. 월·년봉의 추가 조회는 UTC 달력 경계를 따르고 저장 이력이 짧으면 있는 캔들만 표시한다. 형성 중인 봉도 포함될 수 있으며 월·년봉은 유사 패턴 검색 대상으로 추가하지 않는다.

`highlightStartTime`, `highlightEndTime`은 검색 결과 이동 URL 계약에는 포함되어 있지만, 차트에서 강조 구간 overlay 렌더링은 아직 구현하지 않았다.

현재는 백엔드 market data API를 호출한다. 백엔드 연동 세부 내용은 `DOCS/ko/market-data/MARKET_DATA_BACKEND_INTEGRATION_ko.md`를 본다.

## 마이페이지

관련 파일:

- `src/modules/account/pages/AccountPage.tsx`
- `src/modules/account/pages/AccountProfileForm.tsx`
- `src/modules/account/pages/AccountCountryCallingCodeDropdown.tsx`
- `src/modules/account/pages/accountPhoneNumber.ts`
- `src/modules/account/communityActivity/components/AccountCommunityActivity.tsx`
- `src/modules/account/communityActivity/model/useAccountCommunityActivity.ts`
- `src/modules/auth/api/auth.ts`
- `src/modules/community/api/community.ts`

로그아웃 상태:

- 로그인 필요 안내
- Google 로그인 버튼

로그인 상태:

- 읽기 전용 이름/이메일
- 수정 가능한 닉네임/전화번호
- 닉네임 변경 가능 시각과 서버 오류 안내
- `libphonenumber-js` 기반 국가별 전화번호 검증과 E.164 저장
- 작성한 글/댓글, 좋아요한 글/댓글, 스크랩한 글을 10개 단위로 조회
- 댓글 활동에서 원문 게시글의 정확한 댓글 위치로 이동
- 본인인증, 보유 토큰, 결제 정보와 결제 내역은 현재 이용 불가 상태로 표시

프로필 변경:

1. 닉네임과 전화번호 중 변경된 필드만 `PATCH /api/v1/auth/me`로 전송
2. 닉네임은 15자 제한과 변경 가능 시각을 프론트에서도 확인
3. 전화번호는 선택한 국가번호를 포함해 검증하고 E.164 형식으로 전송
4. 성공 응답으로 전역 인증 사용자와 폼 상태를 함께 갱신

커뮤니티 활동은 `/api/v1/community/me/*` API를 탭별로 조회한다. 결제/구독과 토큰 원장 API는 마이페이지 진입 시 호출하지 않으며, 기능을 다시 활성화할 때 별도 패널과 서버 상태 경계를 복원한다.

## 단건 토큰 결제

관련 파일:

- `src/modules/payment/pages/PricingPage.tsx`
- `src/modules/payment/pages/PaymentRedirectPage.tsx`
- `src/modules/payment/model/portone.ts`
- `src/modules/payment/model/pricingPlans.ts`
- `src/modules/payment/model/usePaymentRedirectResult.ts`
- `src/modules/payment/model/usePricingPayment.ts`
- `src/modules/payment/api/payment.ts`

경로:

```text
/pricing
/payment/redirect
```

흐름:

1. 사용자가 `/pricing`에서 단건 토큰 상품 선택
2. 프론트가 결제 직전 확인 모달에서 토큰 유효기간, 환불 기준, 즉시 지급 안내 동의 여부 확인
3. `POST /api/v1/payments/one-time/prepare` 호출
4. 응답의 `storeId`, `channelKey`, `paymentId`, `orderName`, `amount`, `currency`로 `PortOne.requestPayment()` 실행
5. SDK가 오류 `code`를 반환하면 실패 toast 표시
6. SDK가 결제 결과를 반환하면 `POST /api/v1/payments/one-time/confirm` 호출
7. confirm 후 `/api/v1/auth/me` 재조회
8. 모바일/redirect 방식에서는 `/payment/redirect`가 pending `paymentId` 또는 query의 `paymentId`로 confirm 호출

상품 코드:

```text
token_500
token_plus
token_max
```

## 월정액 구독 결제

관련 파일:

- `src/modules/payment/pages/PricingPage.tsx`
- `src/modules/payment/pages/PaymentRedirectPage.tsx`
- `src/modules/payment/model/portone.ts`
- `src/modules/payment/model/pricingPlans.ts`
- `src/modules/payment/model/usePaymentRedirectResult.ts`
- `src/modules/payment/model/usePricingPayment.ts`
- `src/modules/payment/api/payment.ts`

흐름:

1. 사용자가 `/pricing`에서 월정액 플랜 선택
2. `POST /api/v1/subscriptions/prepare` 호출
3. 응답의 `storeId`, `channelKey`, `billingKeyMethod`로 `PortOne.requestIssueBillingKey()` 실행
4. SDK가 오류 `code`를 반환하면 실패 toast 표시
5. SDK가 `billingKey`를 반환하면 `POST /api/v1/subscriptions/start` 호출
6. `subscriptionActivated=true`이면 구독 활성화 안내
7. start 후 `/api/v1/auth/me` 재조회
8. 모바일/redirect 방식에서는 `/payment/redirect`가 query의 `billingKey`와 pending `planCode`로 start 호출

플랜 코드:

```text
plus
plus_x2
```

구독 관리는 `/account`에서 처리한다.

## 약관 및 정책 페이지

관련 파일:

- `src/modules/legal/pages/LegalPage.tsx`
- `src/modules/shell/components/BusinessFooter.tsx`
- `src/app/AppRoutes.tsx`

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

개인정보 보호책임자 이메일은 푸터 고객지원과 동일한 `support@catchnexttrading.com`을 사용합니다. 공통 푸터의 TradingView 링크와 `/licenses/lightweight-charts-LICENSE.txt`, `/licenses/lightweight-charts-NOTICE.txt`는 로그인 없이 접근할 수 있습니다. 고지 방식은 [Lightweight Charts 제작자 고지](../market-data/LIGHTWEIGHT_CHARTS_ATTRIBUTION_ko.md)에 기록합니다.

## 토스트

관련 파일:

- `src/app/App.tsx`
- `src/shared/ui/ToastViewport.tsx`

사용 방식:

- `showToast(message, tone)`
- tone: `info`, `success`, `error`
- 3.8초 후 자동 닫힘
- 클릭하면 즉시 닫힘

## 분석 이벤트

관련 파일:

- `index.html`
- `src/shared/lib/analytics.ts`
- `src/app/App.tsx`
- `src/app/useApplicationSession.ts`
- `src/modules/auth/model/useAuthFlow.ts`
- `src/modules/workspace/model/useWorkspaceSearchFlow.ts`
- `DOCS/ko/ga/ANALYTICS_SETUP_ko.md`

현재 GTM 기반으로 `page_view`, 로그인, 로그아웃, 차트 이미지 선택, 검색 시작/성공/실패, 본인인증 시작 이벤트를 전송한다.

GA4 Measurement ID는 프론트 코드가 아니라 GTM 콘솔에서 관리한다.

로그인 사용자 조회·콜백·회원 정보 갱신 시 `AuthUser.accountId`를 기존 데이터 레이어의 Google `set` 명령으로 전달한다. 로그아웃 성공·세션 만료 시 User-ID를 해제하며, 회원 ID가 없으면 이메일이나 OAuth subject로 대체하지 않는다. `VITE_GTM_ID`가 비어 있는 로컬에서는 전송하지 않는다. 동일 회원의 기기 간 활동 연결에는 GA 보고 ID의 혼합됨 또는 관찰됨 설정이 필요하며, 운영 수집은 배포 후 별도로 검증한다.

상세 이벤트 명세, 정책, 진행 상태, TODO는 `DOCS/ko/ga/ANALYTICS_SETUP_ko.md`를 본다.

## 다음 기능 추가 시 확인할 것

- 새 기능이 여러 화면을 건드리면 플로우 문서에 추가한다.
- 새 API가 생기면 API 계약 문서에도 추가한다.
- 사용자에게 보이는 정책/결제/본인인증 흐름은 PG 심사 문서와도 맞춰야 한다.

## Binance USDⓈ-M 매매일지

로그인 사용자는 `/trading-journal`에서 읽기 전용 API 키 연결 상태와 서버가 확정한 매매일지 등급·보존 한도를 확인한다. 검색 `accountTier`와 매매일지 `journalTier`는 별도 계약이며 프론트가 역할로 등급을 추론하지 않는다. `activeSyncId`로 실행 중인 동기화를 복원하고, 없으면 `lastSyncId`로 최근 사용자 실행 결과를 복원한다. 별도 `historyBackfill`은 과거 수집 상태를 표시한다. 서버가 제공한 TRADE/INCOME/DEPOSIT/WITHDRAWAL 작업의 전체 완료 수·현재 단계·공개 오류를 한 줄 진행 바로 요약하며 작업별 카드는 렌더링하지 않는다. `PARTIALLY_COMPLETED`는 부분완료로 표시하고 진행률 조회를 종료한 뒤 목록·요약·연결을 다시 불러온다. `historyBackfill.WAITING_QUOTA`는 남은 구간 수와 사용자 시간대의 자동 재개 시도를 표시하며 최근 거래용 `지금 동기화`는 계속 사용할 수 있다. 진행 중에는 페이지를 떠나도 서버에서 계속 처리된다고 알린다. 요약 기간은 기본 1개월이며 날짜 지정 범위(최대 3년)는 `summaryFrom/summaryTo/summaryRange`로 보존된다. `전체`는 `summaryRange=all`만 보존하고 `GET /summary`를 날짜 파라미터 없이 호출하며 목록 조회나 페이지를 바꾸지 않는다. 포지션·원장·실제 crypto 입출금은 기본 전체 이력을 10개 단위 숫자 페이지로 조회하고 `page/ledgerPage/walletPage`를 독립적으로 유지한다. 공통 `historyDate`를 선택하면 브라우저 로컬 1일의 시작과 다음 날 시작을 exclusive `from/to`로 세 목록에 보내며, 필터 또는 탭 변경은 해당 페이지를 1로 초기화한다. 페이지 버튼은 최대 10개씩 묶고 범위를 벗어나면 마지막 유효 페이지로 복구한다. 실제 입출금 탭은 방향·자산·금액·nullable 출금 수수료·네트워크·정규화 상태·발생/완료 시각만 보여주며 주소 계열 필드와 txId는 표시하지 않는다. 기간 요약의 `deposits/withdrawals`는 `선물 지갑 유입/유출`로 표시해 실제 입출금과 구분하고, 누적 변화 차트의 오른쪽 Y축은 가격이 아닌 USDT 순변화 금액 눈금이다. 상세 화면은 backend `actions`를 시간순 navigator로 표시하고 하나의 공용 차트에서 선택 action만 교체한다. 구형 fallback은 이벤트 순서의 연속·호환 same-order run만 묶어 첫 `INITIAL_ENTRY`를 보존하며, 다른 orderId의 추가진입과 부분 종료는 각각 유지한다. 최초 진입은 5개 주기에서 과거 context 뒤 진입 다음 캔들부터 최대 120봉을 흐리게 표시하고, 최종 종료가 그 범위에 포함되면 exact-price 점을 추가한다. 추가진입/부분 종료는 5분 차트를 최대 240개 표시한다. 오른쪽 가격축과 체결 가격 좌표의 원형 점, 정확한 체결 시각·가격, 메모 저장 상태를 함께 제공하며 캔들이 없으면 점을 과거 봉에 강제로 붙이지 않는다. `PROFIT/LOSS/BREAKEVEN`은 수익/손실/보합으로만 표시하고 명시적 사유 없이 강제청산을 추론하지 않는다. 원장 화면은 유형 필터로 개별 이벤트를 조회하며 Futures wallet transfer가 Binance 내부 이동이지 온체인 입출금이 아님을 명시한다.

동기화의 `WAITING_RATE_LIMIT`는 같은 작업을 3초 간격으로 계속 조회하며 자동 재개를 안내한다. `retryAt`은 다음 시도 시각으로만 표시하고 완료 예정 시각으로 해석하지 않는다. 새 동기화 버튼을 숨기는 활성 상태에 이 대기도 포함한다. 별도 과거 수집의 월간 `WAITING_QUOTA` 자동 재개와 구분한다. 과거 수집이 실패한 경우에만 `POST /sync/history`로 수동 재시도한다.

매매일지 상단은 선물 탭만 선택 가능하다. 현물 탭은 준비 중으로 비활성화하고, 현재 선물 거래내역만 이용 가능하다고 안내한다. 현물 API 요청이나 URL 상태는 만들지 않는다.

연결·동기화 시작에서 쓰기 권한이 감지되거나 실행 중 동기화가 같은 이유로 실패하면 활성 Binance 권한 필드명과 거래·출금·자금 이동 권한 해제 후 재시도 안내를 보여준다. 권한 검사가 실패하거나 응답이 불완전하면 안전함을 추정하지 않고 확인 실패·재시도를 안내한다.

세부 API 계약과 fixture 실행 방법은 [매매일지 프론트엔드 문서](../trading-journal/TRADING_JOURNAL_FRONTEND_ko.md)를 본다.

## 관리자 사용자 관리와 매매일지 entitlement

1. ADMIN 사용자가 `/admin`의 사용자 관리 카드에서 `/admin/users`로 이동한다.
2. 이메일·닉네임·이름으로 사용자를 검색하고 서버 페이지네이션 목록에서 대상을 선택한다. 원시 사용자 ID를 직접 입력하지 않는다.
3. 검색 계정 등급, 매매일지 configured/effective 등급과 현재 보존 한도를 별도로 확인한다. 설정 없음은 명시적 FREE와 구분한다.
4. FREE 또는 PAID, 적용 시작·종료 시각, 최대 40자의 변경 출처를 입력하고 대상 ID·이메일이 표시된 확인란을 선택한 뒤 저장한다.
5. 저장 성공·실패를 확인한다. PAID 과거 데이터 확장과 FREE 하향·만료 정리는 다음 매매일지 동기화에서 비동기로 적용된다.

통계 API를 목록과 독립적으로 조회해 최근 7일/30일 로그인 유저, 최근 7일 신규 유저, 전체 유저를 표시한다. 로그인 통계 카드를 누르면 `asOf` 기준 7일/30일의 `lastLoginFrom`·`lastLoginTo`를 서버 목록 API에 전달한다. 검색과 페이지 이동에 기간을 유지하고 기간 변경 시 첫 페이지로 이동한다. 목록 합계는 목록 응답의 `totalItems`를 사용하며 통계 새로고침은 선택한 기간을 변경하지 않는다. 사용자 정보는 한 명당 한 줄로 표시하고 `열기`/`접기` 버튼으로 해당 행 아래의 간결한 권한 편집 폼을 펼치거나 접는다. 중복 사용자 카드는 표시하지 않고 적용 내역은 별도 펼침으로 제공한다. 이메일은 말줄임표 포함 최대 30자로 표시하되 전체 값은 툴팁과 접근성 이름에 유지한다. 목록에는 계정 상태·가입/마지막 로그인 시각·검색 요청/게시글/댓글 수를 표시하며 최근 활동 추적은 추가하지 않는다. 모든 관리자 화면은 한국어 전용이다.

세부 API 계약과 fixture 실행 방법은 [매매일지 관리자 entitlement 문서](../admin/trading-journal-entitlement_ko.md)를 본다.

## 관리자 월별 누락분 복구

1. ADMIN 사용자가 `/admin` → Binance 배치 운영 → 수동 실행 → 월별 누락분 복구로 이동한다.
2. 이전 UTC 월, 시장, 전체/개별 심볼, 선택 사유를 입력하고 정규화된 실행 범위를 확인한다.
3. `/api/v1/admin/batch/binance/historical-recovery/manual-requests`에 요청한다. 202는 요청 저장이며 완료가 아니다.
4. 일일·월별 공통 이력에서 접수, 실행기 비활성/실패, 잠금 대기, 실행, 정상/경고 완료를 구분한다. 결과가 불확실한 POST는 자동 재시도하지 않고 이력을 갱신한다.
5. 요청에 연결된 최신 실행을 조회하고, 월 전체 task를 실패·원본 미완료·시장·심볼로 조회한다. 실행 당시 지표와 현재 월 전체 집계는 구분한다.
6. 새로고침으로 상태를 갱신한다. 오류 원인을 확인한 뒤 같은 범위를 재요청하면 서버가 완료 단계를 보존하고 미완료 단계부터 재개한다.

상세 계약은 [배치 대시보드 문서](../admin/binance-batch-dashboard_ko.md)를 참고한다.

## 공개 랜딩 탐색

- 공개 메인(`/`)은 차트 검색 랜딩이고, 매매일지 랜딩은 `/trading-journal/intro`에 있다. 기존 `/chart-search`는 `/`로 이동한다. 두 화면 상단의 `서비스 둘러보기` 글자 링크로 전환한다.
- 공통 헤더의 `매매일지`는 실제 매매일지(`/trading-journal`)로 계속 이동한다. 이름만 `차트 검색`으로 바뀐 기존 작업 공간 링크는 `/workspace`와 비로그인 안내 동작을 유지한다.
- 매매일지 랜딩 CTA는 실제 매매일지로 이동하고, 비로그인 사용자는 기존 로그인 안내를 본다.
- 매매일지 랜딩은 자금 흐름과 선물 지갑 유입·유출, 날짜별 매매 횟수, 포지션 요약, 첫 진입·추가 진입·전체 종료의 차트 복기를 순서대로 보여준다. 자금 차트와 달력은 기능 설명용 그래픽이다. 포지션·타임라인은 Binance USDⓈ-M ETH·BTC 실제 1시간봉에 가상 체결을 얹은 UI이며, 실제 계정 거래가 아니다.
- 자금 차트는 유입을 초록 `+` 원, 유출을 빨강 `−` 원으로 구분한다. 달력은 칸 안에 거래 횟수를 숫자로 표시하고 수익일은 초록, 손실일은 빨강으로 구분한다. 히어로의 대시보드·예시 수치는 실제 계정 데이터가 아니다.
- 자금 차트의 유입·유출 원은 총 4개이며 각각 위쪽 옆에 방향과 금액을 담은 사각형 카드를 항상 표시한다. 모바일에서는 그래픽 내부만 가로 스크롤한다.

## 차트 검색 랜딩 탐색

히어로의 안내 링크는 랜딩 시작점으로 스크롤하고 포커스를 옮깁니다. 마지막 CTA는 기존 선택 파일을 유지한 채 상단 업로드 입력으로 복귀하며 검색을 자동 실행하지 않습니다.

여러 사례는 8초 간격 자동 전환, 마우스 드래그, 터치 스와이프, 좌우 방향키 및 페이지 선택을 지원합니다. 양 끝에서도 같은 방향으로 순환합니다. 마우스 호버·포커스·드래그·화면 밖·비활성 탭·동작 줄이기 설정에서는 자동 전환을 멈춥니다. 한 사례만 있으면 복제 슬라이드와 이동 버튼을 만들지 않습니다.

## Binance API 키 등록 안내

연결 카드의 노란 `API 키 발급·등록 가이드` 링크는 로그인 없이 열 수 있는 `/trading-journal/setup-guide`로 이동합니다. 웹·앱 공식 캡처로 발급 경로와 읽기 전용 권한 설정을 안내하고 `/trading-journal` 등록 화면으로 돌아옵니다. API Key와 Secret은 백엔드에서 각각 암호화해 저장하며 Secret은 다시 표시하지 않습니다.

연결 객체가 확인되기 전에는 모든 하단 거래내역 카드가 흐리게 표시되고 마우스·키보드 입력을 받지 않습니다. 요약·캘린더·포지션·심볼·원장·입출금 API도 호출하지 않습니다. 등록 뒤 자동 활성화하고 연결 해제 뒤 다시 잠급니다. 로그인 계정 드롭다운과 모바일 계정 메뉴에는 매매일지 바로가기를 두지 않으며 주요 내비게이션 링크로 접근합니다.
