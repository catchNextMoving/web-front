# PortOne 본인인증 및 결제 프론트 연동 상태

작성 기준일: 2026-08-26

이 문서는 PortOne V2 기반 다날 한국 본인인증과 KG이니시스 결제 기능의 프론트엔드 구현 상태를 정리한다. 결제 API는 백엔드의 `payment_frontend_contract_ko.md` 계약을 기준으로 반영되어 있다.

## 현재 프론트 상태

### 구현됨

- `@portone/browser-sdk` 의존성이 `package.json`에 추가되어 있다.
- `src/modules/identity/api/identity.ts`가 추가되어 한국 본인인증 prepare/complete API를 호출한다.
- `src/modules/identity/model/portone.ts`가 추가되어 PortOne V2 본인인증 SDK 호출과 redirect pending 상태를 관리한다.
- `src/modules/identity/model/identityVerificationFlow.ts`가 본인인증 prepare, SDK 실행, complete 흐름을 담당한다.
- `src/modules/identity/model/useIdentityVerificationRedirectResult.ts`가 `/identity-verification/redirect` 복귀 처리를 담당한다.
- `/identity-verification/redirect` 라우트와 `IdentityVerificationRedirectPage`가 추가되어 모바일/redirect 본인인증 복귀를 처리한다.
- `src/modules/identity/model/useIdentityVerificationPrompt.ts`의 본인인증 시작 동작은 PortOne 본인인증 prepare/SDK/complete 흐름을 사용한다.
- 본인인증 완료 후 `/api/v1/auth/me`를 다시 조회해 `identityVerified`, `tokenBalance`를 갱신한다.
- `src/modules/payment/api/payment.ts`가 추가되어 단건 결제, 구독, 환불/해지 API를 호출한다.
- `src/modules/payment/model/portone.ts`가 추가되어 PortOne V2 SDK 호출을 감싼다.
- `src/modules/payment/model/usePricingPayment.ts`가 `/pricing`의 결제 시작 흐름을 담당한다.
- `src/modules/payment/model/usePaymentRedirectResult.ts`가 `/payment/redirect` 복귀 처리를 담당한다.
- `src/modules/payment/model/pricingPlans.ts`가 요금제/상품 카탈로그를 i18n 기반으로 제공한다.
- `src/modules/payment/messages.ts`가 결제 관련 사용자 노출 문구를 한국어/영어로 관리한다.
- `/pricing`에서 단건 토큰 결제와 월정액 구독 시작을 실행한다.
- 단건 상품 선택 후 결제 직전 확인 모달에서 토큰 유효기간, 환불 기준, 즉시 지급 안내 동의를 받는다.
- `/payment/redirect` 라우트와 `PaymentRedirectPage`가 추가되어 모바일/redirect 결제 복귀를 처리한다.
- `/account`의 결제, 결제 내역, 본인인증, 보유 토큰 패널은 현재 이용 불가 상태이며 관련 API를 호출하지 않는다.
- `/pricing`과 `/payment/redirect`의 결제 시작·복귀 흐름은 유지한다.

### 아직 남음

- `GET /api/v1/token-ledger` 기반 토큰 원장 API 모듈과 UI는 아직 없다.
- 실제 PortOne 다날 본인인증창과 KG이니시스 결제창 QA는 백엔드 환경값과 PortOne 콘솔 설정이 채워진 뒤 수행해야 한다.

## 공식 문서 기준 핵심 흐름

### 본인인증

PortOne V2 브라우저 SDK는 `PortOne.requestIdentityVerification()`로 본인인증창을 연다. 요청에는 최소한 `storeId`, `identityVerificationId`, `channelKey` 또는 채널 그룹 정보가 필요하다.

현재 구현 흐름:

1. 프론트가 백엔드 prepare API 호출
2. 백엔드가 `storeId`, `channelKey`, `identityVerificationId`를 반환
3. 프론트가 `PortOne.requestIdentityVerification()` 실행
4. SDK 응답에 `code`가 있으면 실패로 처리
5. 성공 시 프론트가 complete API에 `identityVerificationId` 전달
6. 백엔드가 PortOne REST API로 인증 결과를 검증하고, 신규 CI면 무료 토큰 지급
7. 프론트가 `/api/v1/auth/me` 재조회 후 화면 상태 갱신
8. 모바일/redirect 방식에서는 `/identity-verification/redirect`가 복귀 후 complete를 수행

프론트는 다날 secret이나 채널 설정값을 직접 보관하지 않는다. 다날 채널 연결값은 백엔드 환경값과 PortOne 콘솔 설정으로 관리하고, 프론트는 백엔드 prepare 응답의 `storeId`, `channelKey`, `identityVerificationId`만 SDK에 전달한다.

### 단건 토큰 결제

현재 구현 흐름:

1. 사용자가 `/pricing`에서 단건 토큰 상품 선택
2. 프론트가 결제 직전 확인 모달에서 토큰 유효기간, 환불 기준, 즉시 지급 안내 동의를 확인
3. 프론트가 `POST /api/v1/payments/one-time/prepare` 호출
4. 백엔드가 `storeId`, `channelKey`, `paymentId`, `orderName`, `amount`, `currency`, 필요 시 `redirectUrl`, `customer`를 반환
5. 프론트가 `PortOne.requestPayment()` 실행
6. SDK 응답에 `code`가 있으면 실패로 처리
7. 성공 시 프론트가 `POST /api/v1/payments/one-time/confirm`에 `paymentId` 전달
8. confirm 성공 후 `/api/v1/auth/me`를 다시 조회하고 토스트로 결과 안내
9. 모바일/redirect 방식에서는 `/payment/redirect`가 복귀 후 confirm을 수행

상품 코드:

```text
token_500
token_plus
token_max
```

### 구독 결제

현재 구현 흐름:

1. 사용자가 `/pricing`에서 월정액 플랜 선택
2. 프론트가 `POST /api/v1/subscriptions/prepare` 호출
3. 백엔드가 `storeId`, `channelKey`, `billingKeyMethod`, 필요 시 `issueId`, `issueName`, `displayAmount`, `redirectUrl`, `customer`를 반환
4. 프론트가 `PortOne.requestIssueBillingKey()` 실행
5. 빌링키를 받으면 `POST /api/v1/subscriptions/start` 호출
6. `subscriptionActivated=true`일 때 구독 활성화로 안내
7. 모바일/redirect 방식에서는 `/payment/redirect`가 `billingKey`를 받아 start를 수행

결제창과 redirect 모두 `subscriptionActions.ts`의 `startSubscriptionAndRefresh`로 start 응답 후 임시 결제 정보를 정리하고 `/api/v1/auth/me`를 다시 조회한다. 유료 여부는 서버의 `accountTier`만 사용한다.

플랜 코드:

```text
plus
plus_x2
```

### 마이페이지 결제 관리

`/account`의 결제/구독 관리 기능은 현재 비활성화되어 있다. 화면에는 이용 불가 패널만 표시하며, 진입 시 결제·구독 API를 호출하지 않는다.

다시 활성화할 때 연결할 계약:

해지·플랜 변경은 `cancelSubscriptionAndRefresh`, `changeSubscriptionPlanAndRefresh`를 사용해 성공 후 사용자 정보를 다시 조회한다. 해지 후에도 이용 기간이 남으면 `PAID`가 유지될 수 있다. 자세한 계약은 [계정 이용 등급](../frontend/ACCOUNT_TIER_ko.md)을 따른다.

- `GET /api/v1/subscriptions/me`: 현재 구독 상태 조회
- `POST /api/v1/subscriptions/cancel`: 구독 해지
- `POST /api/v1/subscriptions/change-plan`: 구독 플랜 변경
- `GET /api/v1/payments`: 결제 내역 조회
- `POST /api/v1/payments/one-time/refund`: 단건 결제 환불 요청

토큰 원장 조회도 연결되어 있지 않다. 활성화 시 결제 내역과 토큰 원장을 별도 서버 상태와 별도 목록으로 구성한다.

## 현재 본인인증 API 계약

```text
POST /api/v1/identity-verifications/kr/portone/prepare
POST /api/v1/identity-verifications/kr/portone/complete
```

prepare 응답:

```ts
type KrIdentityVerificationPrepareResponse = {
  storeId: string
  channelKey: string
  identityVerificationId: string
}
```

complete 요청:

```ts
type KrIdentityVerificationCompleteRequest = {
  identityVerificationId: string
}
```

complete 응답:

```ts
type KrIdentityVerificationCompleteResponse = {
  verified: boolean
  trialGranted: boolean
  duplicateIdentity: boolean
  tokenBalance: number
}
```

## 현재 결제 API 계약

### 단건 결제

```text
POST /api/v1/payments/one-time/prepare
POST /api/v1/payments/one-time/confirm
POST /api/v1/payments/one-time/refund
GET /api/v1/payments
```

prepare 요청:

```ts
type OneTimePaymentPrepareRequest = {
  productCode: 'token_500' | 'token_plus' | 'token_max'
  payMethod?: 'CARD' | 'EASY_PAY' | 'MOBILE'
  tokenExpirationAgreed: boolean
  refundPolicyAgreed: boolean
  immediateSupplyAgreed: boolean
}
```

prepare 응답:

```ts
type OneTimePaymentPrepareResponse = {
  storeId: string
  channelKey: string
  paymentId: string
  orderName: string
  amount: number
  currency: 'KRW' | 'CURRENCY_KRW'
  payMethod?: 'CARD' | 'EASY_PAY' | 'MOBILE'
  redirectUrl?: string
  customer?: {
    customerId?: string
    fullName?: string
    phoneNumber?: string
    email?: string
  }
}
```

confirm 요청:

```ts
type OneTimePaymentConfirmRequest = {
  paymentId: string
}
```

환불 요청:

```ts
type OneTimePaymentRefundRequest = {
  paymentId: string
  reason?: string
}
```

### 구독

```text
GET /api/v1/subscriptions/me
POST /api/v1/subscriptions/prepare
POST /api/v1/subscriptions/start
POST /api/v1/subscriptions/cancel
POST /api/v1/subscriptions/change-plan
```

prepare 요청:

```ts
type SubscriptionPrepareRequest = {
  planCode: 'plus' | 'plus_x2'
}
```

start 요청:

```ts
type SubscriptionStartRequest = {
  planCode: 'plus' | 'plus_x2'
  billingKey: string
}
```

change-plan 요청:

```ts
type SubscriptionChangePlanRequest = {
  planCode: 'plus' | 'plus_x2'
}
```

## 현재 파일 위치

```text
src/modules/identity/api/identity.ts
src/modules/payment/api/payment.ts
src/modules/identity/model/identityVerificationFlow.ts
src/modules/identity/model/portone.ts
src/modules/identity/model/useIdentityVerificationRedirectResult.ts
src/modules/payment/model/portone.ts
src/modules/payment/model/pricingPlans.ts
src/modules/payment/model/usePaymentRedirectResult.ts
src/modules/payment/model/usePricingPayment.ts
src/modules/identity/messages.ts
src/modules/payment/messages.ts
src/modules/identity/pages/IdentityVerificationRedirectPage.tsx
src/modules/identity/pages/IdentityVerificationRedirectPage.module.css
src/modules/payment/pages/PricingPage.tsx
src/modules/account/pages/AccountPage.tsx
src/modules/payment/pages/PaymentRedirectPage.tsx
src/modules/payment/pages/PaymentRedirectPage.module.css
src/app/AppRoutes.tsx
src/app/routes.ts
src/shared/types.ts
```

## 남은 구현 체크리스트

### 1. 토큰 원장 연결

- `src/modules/{domain}/api/credit.ts` 또는 `src/modules/{domain}/api/token.ts` 추가
- `GET /api/v1/token-ledger` 조회
- 마이페이지에서 결제 내역과 토큰 원장을 분리 표시
- 환불 후 토큰 회수 내역을 원장 기준으로 표시

### 2. 결제 UI 정리

- 마이페이지 결제/구독 관리 기능을 다시 활성화할 때 전용 훅 또는 기능 모듈 복원
- 결제 실패, 사용자 취소, PortOne API 오류, 백엔드 검증 실패 메시지 세분화
- 결제 수단 선택 UI가 필요하면 `CARD`, `EASY_PAY`, `MOBILE` 선택을 노출

### 3. 운영 QA

- 백엔드 PortOne 다날 본인인증 환경값과 KG이니시스 결제 환경값 설정 확인
- PortOne 콘솔 운영 도메인과 본인인증/결제 redirect URL 허용 목록 확인
- 팝업 차단, 모바일 redirect, Safari 브라우저 수동 QA
- 웹훅과 confirm/start 동시 처리 시 멱등성 확인

## 참고 문서

- 백엔드 결제 프론트 계약: `backend/weasel/DOCS/ko/payment/payment_frontend_contract_ko.md`
- PortOne V2 본인인증 연동하기: https://developers.portone.io/opi/ko/extra/identity-verification/readme-v2?v=v2
- PortOne V2 `requestIdentityVerification` 요청 형식: https://developers.portone.io/sdk/ko/v2-sdk/identity-verification-request?v=v2
- PortOne V2 `requestPayment` 요청 형식: https://developers.portone.io/sdk/ko/v2-sdk/payment-request?v=v2
