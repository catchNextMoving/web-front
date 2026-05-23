# PortOne 본인인증 및 결제 프론트 연동 TODO

작성 기준일: 2026-05-19

이 문서는 PortOne V2 기반 본인인증과 토큰 결제 기능을 프론트엔드에서 완성하기 위해 남은 작업을 정리한다. 백엔드 API 계약이 확정되는 대로 이 문서를 구현 체크리스트로 사용한다.

## 현재 프론트 상태

- `src/lib/api/auth.ts`의 `startPhoneVerification()`는 임시 API인 `POST /api/v1/auth/phone-verification/start`에 연결되어 있다.
- `DOCS/ko/frontend/FRONTEND_IMPLEMENTATION_ko.md`에는 PortOne 본인인증의 권장 흐름이 적혀 있지만, 실제 SDK 실행 코드는 아직 없다.
- `@portone/browser-sdk` 의존성이 아직 `package.json`에 없다.
- `src/lib/api/identity.ts`, `src/lib/api/payment.ts`, `src/lib/api/credit.ts` 같은 도메인별 API 파일은 아직 없다.
- `src/pages/AccountPage.tsx`의 결제 영역은 placeholder UI다.
- 본인인증 redirect 처리 라우트와 결제 redirect 처리 라우트가 아직 없다.
- 본인인증 성공 후 `/api/v1/auth/me`를 다시 조회해 `identityVerified`, `tokenBalance`를 갱신하는 실제 완료 흐름이 아직 없다.

## 공식 문서 기준 핵심 흐름

### 본인인증

PortOne V2 브라우저 SDK는 `PortOne.requestIdentityVerification()`로 본인인증창을 연다. 요청에는 최소한 `storeId`, `identityVerificationId`, `channelKey` 또는 채널 그룹 정보가 필요하다.

권장 프론트 흐름:

1. 프론트가 백엔드 prepare API 호출
2. 백엔드가 `storeId`, `channelKey`, `identityVerificationId`, 필요 시 `redirectUrl`, `customer`를 반환
3. 프론트가 `PortOne.requestIdentityVerification()` 실행
4. SDK 응답에 `code`가 있으면 실패로 처리
5. 성공 시 프론트가 complete API에 `identityVerificationId` 전달
6. 백엔드가 PortOne REST API로 인증 결과를 검증하고, 신규 CI면 무료 토큰 지급
7. 프론트가 `/api/v1/auth/me` 재조회 후 화면 상태 갱신

모바일 redirect 방식에서는 SDK 함수 반환값을 사용할 수 없고, `redirectUrl`로 돌아온 쿼리 문자열을 처리해야 한다. 따라서 프론트에는 redirect 완료 페이지 또는 라우트가 필요하다.

### 결제

PortOne V2 브라우저 SDK는 `PortOne.requestPayment()`로 결제창을 연다. 결제 요청에는 일반적으로 `storeId`, `channelKey`, `paymentId`, `orderName`, `totalAmount`, `currency`, `payMethod`, `customer` 등이 들어간다.

권장 프론트 흐름:

1. 사용자가 토큰 상품 선택
2. 프론트가 백엔드 payment prepare API 호출
3. 백엔드가 `storeId`, `channelKey`, `paymentId`, 주문명, 금액, 통화, 결제수단 후보를 반환
4. 프론트가 `PortOne.requestPayment()` 실행
5. SDK 응답에 `code`가 있으면 실패로 처리
6. 성공 시 프론트가 complete 또는 confirm API에 `paymentId` 전달
7. 백엔드가 PortOne REST API와 웹훅 기준으로 결제 성공 여부를 검증하고 토큰 지급
8. 프론트가 결제 결과, 토큰 잔액, 결제 내역, 토큰 원장을 다시 조회

## 백엔드와 먼저 맞춰야 할 API 계약

### 본인인증 API

확정 후보:

```text
POST /api/v1/identity-verifications/kr/portone/prepare
POST /api/v1/identity-verifications/kr/portone/complete
```

prepare 응답에 필요한 값:

```ts
type IdentityVerificationPrepareResponse = {
  storeId: string
  channelKey: string
  identityVerificationId: string
  redirectUrl?: string
  customer?: {
    fullName?: string
    phoneNumber?: string
    email?: string
  }
}
```

complete 요청에 필요한 값:

```ts
type IdentityVerificationCompleteRequest = {
  identityVerificationId: string
}
```

complete 응답에 필요한 값:

```ts
type IdentityVerificationCompleteResponse = {
  identityVerified: boolean
  tokenGranted: number
  tokenBalance: number
}
```

백엔드 확인 사항:

- CI 중복 정책: 이미 다른 계정에서 사용된 CI면 어떻게 응답할지
- 무료 토큰 3개 지급 조건: 최초 인증 성공 기준인지, 신규 CI 기준인지
- 인증 실패, 취소, 중복 CI, 성인 인증 실패 같은 에러 코드와 메시지
- 모바일 redirect 성공 후 complete를 프론트가 호출할지, 백엔드 callback에서 처리할지

### 결제 API

확정 후보:

```text
GET /api/v1/token-products
POST /api/v1/payments/portone/prepare
POST /api/v1/payments/portone/complete
GET /api/v1/payments
GET /api/v1/token-ledger
```

payment prepare 요청에 필요한 값:

```ts
type PaymentPrepareRequest = {
  productId: string
  payMethod?: 'CARD' | 'EASY_PAY' | 'MOBILE'
}
```

payment prepare 응답에 필요한 값:

```ts
type PaymentPrepareResponse = {
  storeId: string
  channelKey: string
  paymentId: string
  orderName: string
  totalAmount: number
  currency: 'CURRENCY_KRW'
  payMethod: 'CARD' | 'EASY_PAY' | 'MOBILE'
  redirectUrl?: string
  customer?: {
    customerId?: string
    fullName?: string
    phoneNumber?: string
    email?: string
  }
}
```

payment complete 요청에 필요한 값:

```ts
type PaymentCompleteRequest = {
  paymentId: string
}
```

payment complete 응답에 필요한 값:

```ts
type PaymentCompleteResponse = {
  paymentStatus: 'PAID' | 'FAILED' | 'CANCELLED' | 'PENDING'
  tokenGranted: number
  tokenBalance: number
}
```

백엔드 확인 사항:

- 결제 금액과 토큰 상품 정보는 반드시 서버에서 결정한다.
- `paymentId`는 서버가 생성하고, 프론트는 재사용하지 않는다.
- 웹훅과 complete API가 동시에 들어와도 토큰이 중복 지급되지 않게 멱등 처리한다.
- 결제 거래 내역과 토큰 원장은 분리한다.
- 취소/환불 시 토큰 회수 정책을 정한다.

## 프론트 구현 체크리스트

### 1. SDK 의존성 추가

- `@portone/browser-sdk` 추가
- `import * as PortOne from '@portone/browser-sdk/v2'` 방식으로 사용

### 2. 본인인증 API 모듈 추가

- `src/lib/api/identity.ts` 추가
- `prepareIdentityVerification()`
- `completeIdentityVerification()`
- PortOne SDK 실행을 감싼 `requestPortOneIdentityVerification()` 또는 훅 추가

### 3. 본인인증 UI 연결

- `src/features/auth/useAuthFlow.ts`의 `handleStartPhoneVerification()`를 기존 임시 API에서 prepare, SDK, complete 흐름으로 교체
- 완료 후 `getCurrentUser()` 재호출
- 성공 toast, 실패 toast, 사용자가 창을 닫은 경우 toast 분리
- 모바일 redirect 처리를 위한 라우트 추가

### 4. 결제 API 모듈 추가

- `src/lib/api/payment.ts` 추가
- 토큰 상품 조회
- 결제 prepare
- 결제 complete
- 결제 내역 조회

### 5. 토큰 원장 API 모듈 추가

- `src/lib/api/credit.ts` 또는 `src/lib/api/token.ts` 추가
- 토큰 사용/지급 내역 조회
- 마이페이지에서 결제 내역과 토큰 원장을 분리 표시

### 6. 결제 UI 추가

- 마이페이지에 토큰 상품 선택 영역 추가
- 결제 수단 선택 UI 추가
- 결제 진행, 성공, 실패, 취소 상태 표시
- 결제 성공 후 `tokenBalance` 갱신
- 결제 내역과 환불 상태 표시

### 7. 라우팅 추가

- `/identity-verification/redirect`
- `/payment/redirect`

현재 앱은 React Router를 사용한다. redirect 화면을 추가할 때는 `src/types.ts`의 `Page`, `src/routes.ts`, `src/AppRoutes.tsx`를 함께 갱신한다.

### 8. 운영 설정 확인

- PortOne `storeId`, `channelKey`는 백엔드 prepare 응답으로 내려받는 방식을 우선한다.
- 프론트 환경변수에 PortOne Secret 또는 API Secret을 두지 않는다.
- 운영 도메인을 PortOne 콘솔과 redirect URL 허용 목록에 맞춘다.
- 팝업 차단, 모바일 리다이렉트, 사파리 브라우저를 수동 QA 범위에 포함한다.

## 구현 순서 제안

1. 백엔드 본인인증 prepare/complete 계약 확정
2. 프론트 `identity.ts`와 SDK wrapper 구현
3. 마이페이지와 가입 직후 모달에서 본인인증 실제 실행
4. 본인인증 redirect 라우트 구현
5. 백엔드 결제 prepare/complete 및 상품 API 계약 확정
6. 프론트 `payment.ts`, 상품 선택 UI, 결제 실행 구현
7. 결제 redirect 라우트와 결제 결과 화면 구현
8. 결제 내역과 토큰 원장 API 연결

## 참고한 공식 문서

- PortOne V2 본인인증 연동하기: https://developers.portone.io/opi/ko/extra/identity-verification/readme-v2?v=v2
- PortOne V2 `requestIdentityVerification` 요청 형식: https://developers.portone.io/sdk/ko/v2-sdk/identity-verification-request?v=v2
- PortOne V2 `requestPayment` 요청 형식: https://developers.portone.io/sdk/ko/v2-sdk/payment-request?v=v2
