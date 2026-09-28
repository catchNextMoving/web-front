# 매매일지 관리자 entitlement 프론트엔드

## 화면과 접근

- ADMIN 사용자는 `/admin`의 매매일지 권한 관리 카드에서 `/admin/users`로 이동한다.
- 일반 사용자는 `/admin/users`에 접근할 수 없다.
- 로컬 UI 검증에만 `VITE_ADMIN_USERS_FIXTURES=true`를 사용할 수 있다. 이 설정은 실제 관리자 권한을 부여하지 않는다.

## 사용자 검색

사용자 ID를 직접 입력하지 않는다. `GET /api/v1/admin/users?query=&page=1&size=20`으로 이메일, 닉네임, 이름을 검색하고 목록에서 대상 사용자를 선택한다. 검색 결과는 서버 페이지네이션을 따르며, `searchAccountTier`와 `effectiveJournalTier`를 서로 다른 값으로 표시한다.

선택 후에는 저장 전에 대상 사용자 ID와 이메일을 함께 보여주고, 운영자가 동일한 문구가 포함된 확인 체크박스를 선택해야 한다. 검색어, 페이지 또는 선택 사용자가 바뀌면 확인 상태를 초기화한다.

## 매매일지 entitlement

- 조회: `GET /api/v1/admin/trading-journal/users/{userId}/entitlement`
- 변경: `PUT /api/v1/admin/trading-journal/users/{userId}/entitlement`
- 변경 필드: `tier`, `validFrom`, `validUntil`, `source`
- `source`는 최대 40자다.
- `validUntil`이 있으면 `validFrom`보다 뒤여야 한다.
- 저장 중에는 중복 요청을 막고, 성공과 실패 상태를 화면에 표시한다.

`configuredTier=null`은 설정 없음이고 명시적인 `FREE`와 구분한다. ADMIN 사용자의 `effectiveJournalTier`는 configured 값과 관계없이 PAID일 수 있으므로 두 값을 함께 표시한다. 검색 등급과 매매일지 등급도 별도 계약이므로 프론트가 한 값을 다른 값으로 추론하지 않는다.

## 적용 시점

권한 변경은 저장 직후 기존 데이터를 동기적으로 다시 구성하지 않는다. 보존 기간·체결 한도·금융 이벤트 한도는 entitlement 응답의 `limits`를 그대로 표시하며 무료·유료에 동일한 고정 한도를 적용한다고 안내하지 않는다. 범위 밖 또는 한도 초과 데이터의 정리는 다음 매매일지 동기화에서 적용된다. 관리 화면은 이 비동기 정책을 운영자에게 명시한다.

## 변경 시 확인

- `npm run typecheck`
- `npm run test:admin:users`
- `npm run test:admin`
- `npm run test:architecture`
- `npm run lint`
- `npm run build`
