# Binance USDⓈ-M 거래일지 프론트엔드

## 상태

- 프론트엔드 구현: 현재 확정 계약 범위 완료
- 백엔드 기준: Weasel의 trading-journal controller/response DTO와 `DOCS/ko/trading-journal/frontend-api_ko.md`
- 검색/분석 서버 의존성: 없음
- 차트: 기존 `lightweight-charts` 재사용, 신규 의존성 없음

백엔드 없이 흐름을 확인할 때만 `VITE_TRADING_JOURNAL_FIXTURES=true`를 사용한다. 운영에서는 이 플래그를 설정하지 않는다.

## 경로와 소유권

- `/trading-journal`: 연결·동기화, 거래일지 등급·보존 한도, 기간 요약, 중요/숨김 상태와 서버 필터가 적용된 포지션·원장 이벤트·실제 입출금 목록
- `/trading-journal/:episodeId`: 중요/숨김 상태, 메모, order 기반 action navigator, 선택 action 공용 차트
- `src/modules/trading-journal/api`: 확정 wire DTO, adapter, HTTP/fixture client
- `src/modules/trading-journal/model`: 비동기 조회, sync polling, mutation
- `src/modules/trading-journal/components`: 캔들·누적 변화 차트와 반응형 스타일
- `src/modules/trading-journal/pages`: 라우트 조합과 URL 상태

## 확정 API

모든 경로는 `/api/v1/trading-journal` 아래에 있고 로그인 세션과 SPA CSRF 계약을 사용한다.

| Method | Path | 프론트 동작 |
| --- | --- | --- |
| `POST` | `/connection` | API key/secret 연결 후 최초 sync 시작 |
| `GET` | `/connection` | fingerprint, 연결 상태, 마지막 동기화, `activeSyncId`, `journalTier`, `limits` 표시·복원 |
| `DELETE` | `/connection` | credential 연결 해제. 가져온 데이터와 메모는 유지 |
| `POST` | `/sync` | `202` sync 시작 |
| `GET` | `/sync/{syncId}` | `QUEUED/RUNNING` 동안 3초 간격 polling, 6개 window 상태 표시 |
| `GET` | `/episodes?page=1&size=10&from=&to=&symbol=&positionSide=&outcome=&important=&visibility=` | 숫자 페이지 기반 포지션 목록. 기본 `visibility=VISIBLE`, 중요 보기 `important=true`, 숨김 보기 `visibility=HIDDEN` |
| `GET` | `/episodes/hidden-counts?...&groupTimeZone=Asia/Seoul` | 현재 포지션 필터와 동일한 조건의 숨김 거래를 진입일 KST 날짜별로 집계 |
| `GET` | `/episodes/{id}` | 이벤트와 timeframe별 차트 |
| `PATCH` | `/episodes/{id}` | `important`/`hidden` 부분 업데이트와 중요 거래 사용량 수신 |
| `PATCH` | `/episodes/{id}/memo` | `{"memo":"..."}`, 최대 4,000자, 성공 `204` |
| `GET` | `/summary?from={epochMs}&to={epochMs}` | 기간 집계와 일별 누적 변화 |
| `GET` | `/ledger?page=1&size=10&from=&to=&eventType=` | 숫자 페이지 기반 원장 목록. `from/to`는 `historyDate` 선택 시에만 전달 |
| `GET` | `/wallet-transactions?page=1&size=10&from=&to=&direction=` | 실제 crypto 입출금 목록. `direction`은 `DEPOSIT\|WITHDRAWAL`이며 주소 필드는 응답·화면에 없음 |

기간 요약은 기본 1개월이며 `1개월/3개월/6개월/1년/3년` 프리셋과 사용자 지정 범위를 제공한다. 선택 범위는 `summaryFrom`, `summaryTo`, `summaryRange` URL 상태로 보존하고 최장 3년을 넘지 못한다. UI의 종료일은 포함으로 표시하며 요청 직전에 시작일 UTC 00:00과 종료일 다음 날 UTC 00:00의 exclusive epoch milliseconds로 변환한다. 이 범위는 `/summary`에만 적용하며 목록 요청과 페이지 상태를 바꾸지 않는다.

포지션·원장·실제 입출금은 기본 전체 기간을 각각 `page`, `ledgerPage`, `walletPage`로 조회하며 한 페이지는 10개다. 응답의 non-null `items,page,size,totalItems,totalPages,hasPrevious,hasNext`를 화면 페이지 모델로 사용하고 페이지 번호는 `1~10`, `11~20`처럼 최대 10개씩 표시한다. 탭 전환 또는 해당 목록 필터 변경은 대상 페이지를 1로 되돌리고, 세 목록의 페이지는 서로 독립적이다. 서버는 범위를 벗어난 요청 page와 정상 total을 함께 반환하므로 화면은 마지막 유효 페이지 또는 1로 복구한다. 숫자 페이지 요청에는 cursor/limit를 보내지 않는다.

`historyDate`는 요약 범위와 독립적인 매매내역 날짜 URL 상태다. native date picker와 `YYYY-MM-DD` 직접 입력을 지원하고 유효한 날짜는 브라우저 로컬 자정부터 다음 날 로컬 자정 전까지를 exclusive `from/to` epoch milliseconds로 세 목록 API에 전달한다. 날짜 적용·해제는 목록 페이지만 1로 초기화하며, 해제하면 `from/to` 없이 전체 이력을 조회한다. 포지션의 `symbol`, `positionSide(BOTH|LONG|SHORT)`, `outcome(PROFIT|LOSS|BREAKEVEN)`, 원장의 `eventType(FUNDING_FEE|FUTURES_WALLET_TRANSFER|OTHER)`, 입출금의 `walletDirection(DEPOSIT|WITHDRAWAL)`도 URL 상태다.

포지션 보기 모드는 `전체 거래`, `중요 거래만 보기`, `숨김 거래`를 URL의 `episodeMode`로 보존한다. 전체 거래는 `visibility=VISIBLE`, 중요 거래는 `important=true&visibility=VISIBLE`, 숨김 거래는 `visibility=HIDDEN`을 사용하며 모드 변경 시 포지션 페이지를 1로 초기화한다. 목록·상세의 중요/숨김 버튼은 서로 독립적인 `PATCH /episodes/{id}` 요청이고 에피소드별 pending 동안 재입력을 막는다. 변경은 먼저 화면에 반영하고 실패 시 이전 상태로 되돌리며, 무료 100개 한도 `409 TRADING_IMPORTANT_EPISODE_LIMIT_EXCEEDED`는 일반 네트워크 오류와 분리해 안내한다. 성공 후 목록과 날짜별 숨김 개수를 다시 조회하고 마지막 카드가 사라져 현재 페이지가 비면 기존 페이지 보정 규칙을 적용한다.

포지션 날짜 그룹과 카드 시각은 모두 `openedAt`을 `Asia/Seoul`로 변환한다. `hidden-counts`도 같은 zone을 명시하며, 주별 보기에서는 서버의 일별 count를 월요일 시작 주 키로 합산한다. 보이는 날짜 그룹 아래의 `숨긴 거래 N개 보기`는 그 일/주의 숨김 목록을 10개씩 inline 조회하고 더보기로 확장한다. 숨김 거래가 현재 페이지의 어떤 보이는 날짜 그룹에도 속하지 않으면 전용 `숨김 거래` 모드에서 복구한다.

`GET /connection`의 `journalTier`와 `limits`가 거래일지 보존 정책의 단일 진실 원천이다. 인증 사용자의 검색 등급인 `accountTier`와 결합하거나 관리자 역할을 프론트에서 추론하지 않는다. `FREE`는 최근 1년·fills 10,000개·ledger events 15,000개, `PAID`(ADMIN의 effective tier 포함)는 최근 3년·fills 50,000개·ledger events 100,000개다. 상향 후 다음 동기화는 3년 범위를 backfill하고, 하향 후 다음 동기화는 1년 초과 또는 무료 한도 초과 데이터를 영구 정리한다. 정책 범위 초과 `400 TRADING_JOURNAL_POLICY_RANGE_EXCEEDED`의 details에는 `journalTier`, `historyYears`, `maxFills`, `maxLedgerEvents`, `earliestAllowedAt`이 온다. 현재 connection 응답은 사용량 count를 제공하지 않으므로 화면은 서버가 준 한도만 표시한다.

## 동기화 표시

동기화는 서버가 사용자 거래일지 등급에 맞춰 정한 범위를 처리한다. 기존 `TRADE/INCOME`과 별개로 실제 입출금 `DEPOSIT/WITHDRAWAL` window를 추가하며, 프론트는 고정 개수를 추론하지 않고 Sync DTO의 진행률과 window 목록을 그대로 표시한다.

- `QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`
- 고정된 `from/to`
- `type(INITIAL|INCREMENTAL|BACKFILL)`
- `importedFills`, `importedLedgerEvents`, `importedDeposits`, `importedWithdrawals`
- `completedWindows / totalWindows` 기반 determinate progress
- 각 window의 `kind`, `from/to`, `status`, `attemptCount`, `errorCode`

`GET /connection`의 `activeSyncId`가 있으면 `GET /sync/{id}`를 즉시 호출해 새로고침 뒤 진행 상태를 복원하고 polling을 재개한다. `REQUEST_UNCERTAIN`과 `FAILED`는 공개 오류 코드와 함께 실패 상태로 강조한다.

## DTO adapter와 차트

`TradingJournalResponses`를 그대로 wire 타입으로 정의하고 화면 모델에서만 이름을 정규화한다.

- `commission → fee`, `fundingFee → funding`, `outcome → result`
- 상세 응답의 nullable `memo`는 편집 모델에서 빈 문자열로 정규화
- 목록 DTO의 `averageEntryPrice`, `averageExitPrice`, `fillCount`를 카드에 표시한다. 가격은 일반적으로 소수 3자리에서 반올림하고, 0.1 미만은 선행 0 뒤의 유효 소수 3자리가 사라지지 않도록 정밀도를 확장한다.
- 목록·상세 DTO의 additive `important`, `hidden`을 화면 상태로 보존하며 구형 fixture/응답은 `false`로 안전하게 정규화
- 상세는 백엔드의 표시 전용 `actions`를 우선 사용한다. `actions`가 아직 없는 구형 응답의 `events`는 adapter에서만 이벤트 순서를 보존한 연속 run으로 집계한다.
- 구형 fallback도 시간 간격이나 전역 `orderId`로 병합하지 않는다. 같은 시각이어도 다른 `orderId`는 별도 action이며, 연속된 같은 `orderId`와 같은 진입/종료 계열만 한 action이 된다. 첫 주문의 `INITIAL_ENTRY + SCALE_IN` 분할 체결은 `INITIAL_ENTRY`를 유지하고, 뒤에 다시 나타난 같은 주문 ID는 새 run으로 남긴다.
- 한 action의 가격은 `allocatedQuantity × fill.price` 수량가중 평균, 시각은 마지막 체결 시각, `fillCount`는 원본 체결 수다.
- `PROFIT/LOSS/BREAKEVEN`은 각각 `수익/손실/보합`으로만 표시한다. 명시적 청산 사유 필드가 없는 현재 계약에서는 강제청산을 추론하지 않는다.
- `charts` record를 화면용 배열로 변환
- candle `openTimeEpochSeconds`는 그대로 사용
- marker `executedAtEpochMs`는 밀리초를 보존

차트 정책은 다음과 같다.

- 상세에는 공용 차트 인스턴스 하나만 두고 `진입`, `추가 진입 N`, `부분 종료 N`, `전체 종료` navigator로 action을 선택한다. navigator는 시간 순서, 방향키/Home/End 이동, 모바일 가로 스크롤을 지원한다.
- `INITIAL_ENTRY`: `5m`, `1h`, `4h`, `1d`, `1w`. 과거 context 최대 240개 뒤에 진입 다음 봉부터 continuation 최대 120개를 받는다.
- `FINAL_EXIT`: `5m`, `1h`, `4h`, `1d`, `1w`, 각 최대 240개
- `SCALE_IN`, `PARTIAL_EXIT`: `5m`, 최대 240개
- 서버가 반환한 과거→현재 캔들만 표시하며 미래 봉을 추가하지 않는다.
- `continuationStartIndex`부터의 봉은 낮은 불투명도로 표시하고 진입 봉은 선명하게 유지한다. 프론트도 후속 구간을 최대 120봉으로 제한한다.
- `continuationStatus`는 `NONE | FINAL_EXIT_INCLUDED | CAPPED_120 | OPEN_POSITION_120`이며, 필드가 없는 구형 응답은 진입 marker가 속한 봉의 다음 index를 안전하게 계산한다.
- nullable `finalExitMarker`가 표시 범위에 포함되면 정확한 종료 체결가에 이중 원형 point를 추가한다. 필드가 없는 구형 응답도 최종 종료 action과 진입 차트가 같은 시각 구간을 포함할 때만 marker를 파생한다.
- 오른쪽 가격축은 심볼 가격 규모에 맞춘 precision과 최소 84px 폭을 사용한다.
- 화살표 마커 대신 체결 시각이 속한 캔들의 `marker.price` 좌표에 이중 원형 point series를 표시한다. 내부 색은 BUY/SELL, 테두리는 진입/추가진입/부분청산/최종종료를 구분한다.
- 체결 시각을 포함하는 캔들이 없으면 과거 마지막 봉에 점을 붙이지 않고 데이터 부족 안내를 표시한다.
- 범례에는 정확한 체결 밀리초·가격을 별도로 표시한다.
- 이는 5분봉 내부 tick 경로 복원이 아니다.
- 선택 action 아래에는 정확한 시각, 수량, 평균 가격, 잔량, 배분 PnL/수수료, 주문 ID와 분할 체결 수를 표시한다. 원본 fill은 접힌 상세에서만 노출한다.

## 금융 의미와 원장 화면

summary의 `deposits/withdrawals`는 온체인 입출금이 아니라 USD-M Futures wallet transfer의 부호 방향이다. 화면에는 각각 `선물 지갑 유입`과 `선물 지갑 유출`로 표시해 별도 `실제 입출금` 탭과 구분한다. 누적 변화 차트의 오른쪽 Y축은 가격이 아닌 누적 순변화 USDT 금액 눈금을 항상 표시한다. 원장 탭은 `/ledger`의 개별 이벤트를 숫자 페이지로 조회하고 `eventType`, `incomeType`, `asset`, `symbol`, `amount`, `occurredAt`, `transactionId`를 표시한다. `FUTURES_WALLET_TRANSFER`는 Binance 내부 Futures 지갑 이동이며 온체인 입출금으로 표현하지 않는다.

실제 crypto 입출금은 별도 입출금 탭에서 `/wallet-transactions`를 조회한다. 화면은 방향, 자산, 금액, 출금 수수료, 네트워크, 정규화된 상태, 발생 시각, 완료 시각을 표시한다. 입금의 수수료는 `0`으로 추정하지 않고 nullable `withdrawalFee`를 `—`로 표시한다. 백엔드 응답에 주소·주소 태그·출처 주소는 없으며 프론트 adapter와 UI에도 추가하지 않는다. `recordId`, `statusOriginal`, `txId`는 wire 계약에 존재하지만 현재 화면에서는 표시하지 않고, 상태는 `statusNormalized`를 한국어·영어 메시지로 변환한다.

`financialsComplete=false`일 수 있고 다른 자산 수수료는 `commissionByAsset`에 남는다. Hedge funding 배분은 거래소가 제공한 정확한 position-side 귀속이 아니라 당시 절대 수량 비율의 결정적 추정이다.

## 검증

```powershell
npm.cmd run test:trading-journal
npm.cmd run test:architecture
npm.cmd run lint
npm.cmd run build
```

API 테스트는 숫자 페이지와 `important/visibility` 직렬화, KST 숨김 count, 플래그 PATCH/사용량, fixture의 기본 숨김 제외·복구, 실제 입출금 wire adapter의 주소·내부 필드 차단, nullable memo 정규화, 확정 `actions` 계약 우선순위, continuation additive 필드와 `PATCH /memo` 204를 검증한다. 기간·페이지 테스트는 KST 자정 인접 진입일과 주별 숨김 count 합산, 로컬 달력 날짜, UTC exclusive 요약 종료 경계, 3년 상한, summary URL 복원과 페이지 그룹을 검증한다. flow 테스트는 중요/숨김 모드와 페이지 초기화, 카드·상세 토글, 에피소드별 pending, 무료 100개 409 롤백, 날짜별 숨김 펼치기·해제, mutation 후 빈 페이지 보정과 기존 목록·메모·차트 흐름을 검증한다.
