# 계정 이용 등급

## 응답 및 상태

`GET /api/v1/auth/me`와 `PATCH /api/v1/auth/me` 응답의 `accountTier`는 `FREE` 또는 `PAID`다.
`src/modules/auth/api/auth.ts`가 이를 필수 `AuthUser.accountTier`로 정규화하며, 이전 백엔드처럼 필드가 없거나 알 수 없는 값이면 `FREE`로 처리한다. 로그인, 세션 복원, 프로필 수정, 사용자 정보 갱신 모두 동일한 변환을 사용한다.

- 관리자 권한은 기존 `role`로 판단한다. `PAID`는 관리자 권한을 부여하지 않는다.
- 이용 등급은 서버가 반환한 `accountTier`만 사용한다. 관리자 여부, 토큰 잔액, 구독 상태로 추정하지 않는다.
- 계정 프로필과 요금제 화면에 한·영 등급을 표시한다. 프로필에서 등급을 수정할 수 없다.
- 프로필 PATCH는 `nickname`, `phoneNumber`만 전송한다. 검색 요청에 등급을 추가하지 않는다. 메인서버가 검색 접수 시 등급을 결정한다.

## 구독 변경 이후 갱신

`src/modules/payment/model/subscriptionActions.ts`는 구독 변경 성공 후 사용자 정보 재조회를 기다린다.

| 작업 | 처리 |
| --- | --- |
| 구독 결제 창 완료·redirect 복귀 | `startSubscriptionAndRefresh`로 구독 시작, 임시 결제 정보 정리, 사용자 정보 갱신 |
| 구독 해지 | `cancelSubscriptionAndRefresh` 준비. 해지 응답만으로 무료 등급을 적용하지 않음 |
| 플랜 변경 | `changeSubscriptionPlanAndRefresh` 준비. 현재·예약 플랜으로 등급을 추정하지 않음 |

해지·플랜 변경 UI와 계정 결제 패널은 현재 비활성 상태를 유지한다. 향후 UI 활성화 시 위 공통 함수를 사용해야 한다. 해지해도 이용 기간이 남으면 서버가 `PAID`를 반환할 수 있다.
사용자 정보 재조회 실패는 호출자에게 전달하며 구독 변경 요청을 자동 재시도하지 않는다. 단건 결제 후 사용자 정보 갱신도 기존대로 유지한다.

## 범위

검색 요청·결과·SSE 계약은 변경하지 않는다. 복잡한 자연어 요청의 UI 제한 및 업그레이드 안내는 검색 서버 오류 계약이 확정된 뒤 별도로 연결한다.
관련 검증은 인증 API·로그인·프로필 테스트와 `scripts/payment/subscription-account-tier.test.tsx`에서 수행한다. 실제 결제는 실행하지 않는다.
