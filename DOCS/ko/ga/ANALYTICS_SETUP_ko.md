# ANALYTICS_SETUP

이 문서는 `catchnexttrading` 프론트엔드의 GTM/GA4 연동 방식, 이벤트 정책, 현재 진행 상태, 앞으로 해야 할 일을 정리한다.

## 1) 연동 방식

현재 프론트엔드는 Google Tag Manager를 통해 GA4로 이벤트를 전달한다.

```text
GTM Container ID: GTM-54FBBFL8
GA4 Measurement ID: G-VLVGD84Q8K
```

코드에는 GTM Container ID만 환경변수로 둔다.

```text
VITE_GTM_ID=GTM-54FBBFL8
```

GA4 Measurement ID는 프론트 코드에 직접 넣지 않는다. GTM 콘솔의 Google tag 또는 GA4 태그 설정에서 관리한다.

관련 파일:

- `index.html`
- `src/lib/analytics.ts`
- `src/App.tsx`
- `src/features/auth/useAuthFlow.ts`
- `src/features/search/useChartSearchFlow.ts`

## 2) 기본 정책

- 이벤트 이름은 영문 `snake_case`를 사용한다.
- 사용자 이메일, 이름, 파일명, OAuth subject 같은 식별 가능 정보는 GA/GTM으로 보내지 않는다.
- 업로드 파일은 `file_type`, `file_size_bucket`처럼 분석 가능한 비식별 값만 보낸다.
- 금액, 결제, 토큰 이벤트는 PG/결제 정책이 확정된 뒤 별도 이벤트 명세를 추가한다.
- 프론트에서 진짜로 알 수 없는 이벤트는 임의 추정하지 않는다.
- 회원가입 완료 여부처럼 백엔드 판단이 필요한 값은 API 응답 필드가 생긴 뒤 전송한다.
- GTM 태그 설정 변경 후에는 Preview/DebugView에서 이벤트 수신 여부를 확인한다.

## 3) 현재 구현된 이벤트

### `page_view`

발생 시점:

- 앱 최초 진입
- SPA 내부 페이지 변경

파라미터:

```text
page_location
page_path
page_title
```

GTM/GA4 설정 상태:

- Google tag 자동 page view는 중복 방지를 위해 사용하지 않는다.
- GTM Data Layer Variable 3개를 생성했다.
  - `DLV - page_location` -> `page_location`
  - `DLV - page_path` -> `page_path`
  - `DLV - page_title` -> `page_title`
- GTM Custom Event Trigger `page_view`를 생성했다.
- 별도 GA4 Event 태그에서 `page_view`를 GA4로 전송한다.
- GA4 Event 태그는 위 DLV 변수 3개를 이벤트 파라미터로 매핑한다.

### `login_start`

발생 시점:

- 사용자가 Google 로그인 버튼을 눌러 OAuth 이동을 시작할 때

파라미터:

```text
method: google
```

### `login_complete`

발생 시점:

- `/auth/callback`에서 `GET /api/v1/auth/me`가 사용자 정보를 정상 반환할 때

파라미터:

```text
method
identity_verified
user_status
```

주의:

- 현재는 기존 회원 로그인과 신규 회원가입 완료를 구분하지 않는다.

### `login_failed`

발생 시점:

- 로그인 리다이렉트 실패
- 인증 콜백 후 사용자 조회 실패
- 인증 콜백 후 사용자 정보가 비어 있음

파라미터:

```text
reason
```

### `logout_complete`

발생 시점:

- 로그아웃 API가 성공한 뒤

파라미터:

```text
없음
```

### `chart_image_selected`

발생 시점:

- 사용자가 차트 이미지를 선택하거나 드래그 앤 드롭했을 때

파라미터:

```text
file_type
file_size_bucket
```

`file_size_bucket` 값:

```text
under_1mb
1mb_to_4mb
4mb_to_8mb
over_8mb
```

### `chart_search_start`

발생 시점:

- 유사 차트 검색 요청을 시작할 때

파라미터:

```text
file_type
file_size_bucket
has_prompt
```

### `chart_search_success`

발생 시점:

- 유사 차트 검색 요청이 성공했을 때

파라미터:

```text
result_count
top_similarity
```

### `chart_search_failure`

발생 시점:

- 유사 차트 검색 요청이 실패했을 때

파라미터:

```text
reason
```

### `chart_history_select`

발생 시점:

- 사용자가 워크스페이스에서 검색 이력을 선택할 때

파라미터:

```text
result_count
```

### `phone_verification_prompt_shown`

발생 시점:

- 로그인 후 본인인증 유도 모달이 표시될 때

파라미터:

```text
source
```

### `phone_verification_prompt_dismissed`

발생 시점:

- 사용자가 본인인증 유도 모달을 닫거나 나중에 하기를 선택할 때

파라미터:

```text
없음
```

### `phone_verification_start`

발생 시점:

- 사용자가 본인인증 시작 버튼을 누를 때

파라미터:

```text
source
```

## 4) 설계했지만 아직 미구현인 이벤트

### `sign_up_complete`

목적:

- 신규 회원가입 완료 전환 측정

현재 상태:

- 프론트는 `/auth/callback` 이후 `/me` 응답만 보고 있다.
- 현재 응답만으로 신규 가입인지 기존 로그인인지 안정적으로 구분할 수 없다.

필요 백엔드 계약 예시:

```json
{
  "isNewUser": true,
  "provider": "google"
}
```

또는 인증 콜백 후 별도 응답/쿼리/세션 상태로 아래 값을 전달한다.

```text
auth_result: sign_up | login
```

전송 예정 파라미터:

```text
method
```

### `phone_verification_start_failed`

목적:

- 본인인증 시작 API 실패 측정

상태:

- 현재 토스트 문자열 정리와 함께 연결한다.

### `purchase_start`

목적:

- 토큰 구매 플로우 시작 측정

상태:

- PortOne 결제 플로우 확정 후 추가한다.

### `purchase_complete`

목적:

- 결제 완료 전환 측정

상태:

- 결제 검증 API와 주문/상품 모델 확정 후 추가한다.

주의:

- 결제 금액, 상품 ID, 통화, 주문 ID 정책은 PG/정산/개인정보 정책과 함께 확정한다.

### `token_credit_granted`

목적:

- 본인인증 보상, 구매, 운영 지급 등 토큰 적립 측정

상태:

- 토큰 원장 API 확정 후 추가한다.

## 5) GTM 설정 상태

완료된 설정:

1. `G-VLVGD84Q8K`를 목적지로 하는 Google tag 또는 GA4 태그를 설정한다.
2. Google tag의 자동 page view를 끄거나 GA4 전송 기준에서 제외해 중복 집계를 방지한다.
3. `page_location`, `page_path`, `page_title` Data Layer Variable을 생성한다.
4. `page_view` Custom Event Trigger를 생성한다.
5. 별도 GA4 Event 태그에서 프론트가 push한 `page_view`를 GA4로 전송한다.
6. `page_view` GA4 Event 태그에 아래 파라미터를 매핑한다.

```text
page_location = {{DLV - page_location}}
page_path = {{DLV - page_path}}
page_title = {{DLV - page_title}}
```

페이지뷰 중복 방지 기준:

- GTM의 Google tag가 자동 페이지뷰를 보내는 경우, 프론트의 `page_view` 이벤트를 GA4 page_view로 다시 매핑하지 않는다.
- SPA 경로 변경까지 정확히 보려면 GTM 기본 페이지뷰 대신 프론트의 `page_view` 이벤트를 기준으로 잡는다.
- 둘 중 하나만 운영 기준으로 선택한다.

남은 GTM 설정:

- `login_start`, `login_complete`, `login_failed`, `logout_complete` 이벤트를 GA4 Event 태그로 연결한다.
- `chart_image_selected`, `chart_search_start`, `chart_search_success`, `chart_search_failure`, `chart_history_select` 이벤트를 GA4 Event 태그로 연결한다.
- `phone_verification_prompt_shown`, `phone_verification_prompt_dismissed`, `phone_verification_start`, `phone_verification_start_failed` 이벤트를 GA4 Event 태그로 연결한다.
- 필요한 이벤트 파라미터를 GA4 custom dimension/metric으로 등록한다.
- Preview 모드와 GA4 DebugView에서 각 이벤트 이름과 파라미터를 확인한다.

## 6) 개발 TODO

- 백엔드 인증 응답에 신규 가입 여부를 추가한 뒤 `sign_up_complete`를 구현한다.
- 검색 API가 실제 백엔드로 완전히 연결되면 실패 사유를 더 세분화한다.
- 결제/토큰 플로우 확정 후 구매 및 토큰 이벤트를 추가한다.
- 이벤트가 늘어나면 `src/lib/analytics.ts`의 이벤트 타입을 도메인별 파일로 분리한다.
- 운영 배포 secret `FRONTEND_PROD_ENV`에 `VITE_GTM_ID=GTM-54FBBFL8`가 포함되어 있는지 배포 체크리스트에 추가한다.

## 7) 검증 방법

로컬 코드 검증:

```bash
npm run build
npm run lint
```

브라우저 검증:

1. GTM Preview로 사이트에 연결한다.
2. 홈 진입 후 `page_view` 확인
3. Google 로그인 버튼 클릭 후 `login_start` 확인
4. 인증 콜백 후 `login_complete` 또는 `login_failed` 확인
5. 이미지 업로드 후 `chart_image_selected` 확인
6. 검색 실행 후 `chart_search_start`, `chart_search_success` 또는 `chart_search_failure` 확인
