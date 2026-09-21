# Binance USDⓈ-M 거래일지 프론트엔드

## 상태

- 프론트엔드 구현: 현재 확정 계약 범위 완료
- 백엔드 기준: `C:/Users/user/.codex/worktrees/615e/weasel`의 controller/response DTO와 `DOCS/ko/trading-journal/frontend-api_ko.md`
- 검색/분석 서버 의존성: 없음
- 차트: 기존 `lightweight-charts` 재사용, 신규 의존성 없음

백엔드 없이 흐름을 확인할 때만 `VITE_TRADING_JOURNAL_FIXTURES=true`를 사용한다. 운영에서는 이 플래그를 설정하지 않는다.

## 경로와 소유권

- `/trading-journal`: 연결·동기화, 기간 요약, 서버 필터가 적용된 포지션 목록, 원장 이벤트 목록
- `/trading-journal/:episodeId`: 메모, order 기반 action navigator, 선택 action 공용 차트
- `src/modules/trading-journal/api`: 확정 wire DTO, adapter, HTTP/fixture client
- `src/modules/trading-journal/model`: 비동기 조회, sync polling, mutation
- `src/modules/trading-journal/components`: 캔들·누적 변화 차트와 반응형 스타일
- `src/modules/trading-journal/pages`: 라우트 조합과 URL 상태

## 확정 API

모든 경로는 `/api/v1/trading-journal` 아래에 있고 로그인 세션과 SPA CSRF 계약을 사용한다.

| Method | Path | 프론트 동작 |
| --- | --- | --- |
| `POST` | `/connection` | API key/secret 연결 후 최초 sync 시작 |
| `GET` | `/connection` | fingerprint, 연결 상태, 마지막 동기화와 `activeSyncId` 표시·복원 |
| `DELETE` | `/connection` | credential 연결 해제. 가져온 데이터와 메모는 유지 |
| `POST` | `/sync` | `202` sync 시작 |
| `GET` | `/sync/{syncId}` | `QUEUED/RUNNING` 동안 3초 간격 polling, 6개 window 상태 표시 |
| `GET` | `/episodes?from={epochMs}&to={epochMs}&limit=10&cursor={opaque}&symbol=&positionSide=&outcome=` | 필터 hash가 포함된 keyset 목록 |
| `GET` | `/episodes/{id}` | 이벤트와 timeframe별 차트 |
| `PATCH` | `/episodes/{id}/memo` | `{"memo":"..."}`, 최대 4,000자, 성공 `204` |
| `GET` | `/summary?from={epochMs}&to={epochMs}` | 기간 집계와 일별 누적 변화 |
| `GET` | `/ledger?from={epochMs}&to={epochMs}&eventType=&limit=10&cursor={opaque}` | 개별 원장 이벤트 keyset 목록 |

공통 조회 기간은 기본 1개월이며 `1개월/3개월/6개월/1년/3년` 프리셋과 사용자 지정 범위를 제공한다. 선택 범위는 `from`, `to`, `range` URL 상태로 보존하고 최장 3년을 넘지 못한다. UI의 종료일은 포함으로 표시하며 요청 직전에 시작일 UTC 00:00과 종료일 다음 날 UTC 00:00의 exclusive epoch milliseconds로 변환한다. 같은 범위가 기간 요약, 포지션, 원장 이벤트에 함께 적용된다. 포지션은 진입일, 원장은 발생일, 요약은 기간 내 체결 및 자금 이동을 기준으로 한다. 포지션의 `symbol`, `positionSide(BOTH|LONG|SHORT)`, `outcome(PROFIT|LOSS|BREAKEVEN)`과 원장의 `eventType(FUNDING_FEE|FUTURES_WALLET_TRANSFER|OTHER)`도 URL 상태다.

포지션은 `cursor/trail`, 원장은 `ledgerCursor/ledgerTrail`을 별도로 보존한다. 필터 조합은 서버 cursor hash에 포함되므로 기간이나 필터를 적용할 때 해당 cursor 상태를 제거한다. 공통 기간 변경은 두 목록의 cursor를 모두 초기화한다.

## 동기화 표시

최초 동기화는 최근 최대 3년을 연간 세 구간으로 나누고 각 구간의 TRADE/INCOME archive를 별도로 처리해 총 6개 window를 추적한다. 프론트는 Sync DTO가 제공하는 다음 상태를 그대로 표시한다.

- `QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`
- 고정된 `from/to`
- `importedFills`, `importedLedgerEvents`
- `completedWindows / totalWindows` 기반 determinate progress
- 각 window의 `kind`, `from/to`, `status`, `attemptCount`, `errorCode`

`GET /connection`의 `activeSyncId`가 있으면 `GET /sync/{id}`를 즉시 호출해 새로고침 뒤 진행 상태를 복원하고 polling을 재개한다. `REQUEST_UNCERTAIN`과 `FAILED`는 공개 오류 코드와 함께 실패 상태로 강조한다.

## DTO adapter와 차트

`TradingJournalResponses`를 그대로 wire 타입으로 정의하고 화면 모델에서만 이름을 정규화한다.

- `commission → fee`, `fundingFee → funding`, `outcome → result`
- 상세 응답의 nullable `memo`는 편집 모델에서 빈 문자열로 정규화
- 목록 DTO의 `averageEntryPrice`, `averageExitPrice`, `fillCount`를 카드에 그대로 표시
- 상세는 백엔드의 표시 전용 `actions`를 우선 사용한다. `actions`가 아직 없는 구형 응답의 `events`는 adapter에서만 `orderId`로 집계한다.
- 구형 fallback도 시간 간격으로 병합하지 않는다. 같은 시각이어도 다른 `orderId`는 별도 action이며, 같은 `orderId`의 연속 분할 종료만 한 action이 된다.
- 한 action의 가격은 `allocatedQuantity × fill.price` 수량가중 평균, 시각은 마지막 체결 시각, `fillCount`는 원본 체결 수다.
- `PROFIT/LOSS/BREAKEVEN`은 각각 `수익/손실/보합`으로만 표시한다. 명시적 청산 사유 필드가 없는 현재 계약에서는 강제청산을 추론하지 않는다.
- `charts` record를 화면용 배열로 변환
- candle `openTimeEpochSeconds`는 그대로 사용
- marker `executedAtEpochMs`는 밀리초를 보존

차트 정책은 다음과 같다.

- 상세에는 공용 차트 인스턴스 하나만 두고 `진입`, `추가 진입 N`, `부분 종료 N`, `전체 종료` navigator로 action을 선택한다. navigator는 시간 순서, 방향키/Home/End 이동, 모바일 가로 스크롤을 지원한다.
- `INITIAL_ENTRY`, `FINAL_EXIT`: `5m`, `1h`, `4h`, `1d`, `1w`, 각 최대 240개
- `SCALE_IN`, `PARTIAL_EXIT`: `5m`, 최대 240개
- 서버가 반환한 과거→현재 캔들만 표시하며 미래 봉을 추가하지 않는다.
- 오른쪽 가격축은 심볼 가격 규모에 맞춘 precision과 최소 84px 폭을 사용한다.
- 화살표 마커 대신 체결 시각이 속한 캔들의 `marker.price` 좌표에 이중 원형 point series를 표시한다. 내부 색은 BUY/SELL, 테두리는 진입/추가진입/부분청산/최종종료를 구분한다.
- 체결 시각을 포함하는 캔들이 없으면 과거 마지막 봉에 점을 붙이지 않고 데이터 부족 안내를 표시한다.
- 범례에는 정확한 체결 밀리초·가격을 별도로 표시한다.
- 이는 5분봉 내부 tick 경로 복원이 아니다.
- 선택 action 아래에는 정확한 시각, 수량, 평균 가격, 잔량, 배분 PnL/수수료, 주문 ID와 분할 체결 수를 표시한다. 원본 fill은 접힌 상세에서만 노출한다.

## 금융 의미와 원장 화면

summary의 `deposits/withdrawals`는 온체인 입출금이 아니라 USD-M Futures wallet transfer의 부호 방향이다. 원장 탭은 `/ledger`의 개별 이벤트를 cursor로 조회하고 `eventType`, `incomeType`, `asset`, `symbol`, `amount`, `occurredAt`, `transactionId`를 표시한다. `FUTURES_WALLET_TRANSFER`는 온체인 입출금으로 표현하지 않는다.

`financialsComplete=false`일 수 있고 다른 자산 수수료는 `commissionByAsset`에 남는다. Hedge funding 배분은 거래소가 제공한 정확한 position-side 귀속이 아니라 당시 절대 수량 비율의 결정적 추정이다.

## 검증

```powershell
npm.cmd run test:trading-journal
npm.cmd run test:architecture
npm.cmd run lint
npm.cmd run build
```

API 테스트는 포지션 필터 hash 입력, 독립 ledger cursor/필터, nullable memo 정규화, 확정 `actions` 계약 우선순위, orderId별 fallback 집계, 정확한 marker timestamp, `PATCH /memo` 204를 검증한다. 기간 테스트는 로컬 달력 날짜, UTC exclusive 종료 경계, 윤일, 3년 상한과 URL 복원을 검증한다. chart renderer 테스트는 240개 전체 전달, 오른쪽 가격축, 가격 좌표 point series, 같은 인스턴스의 데이터 교체와 누락 캔들 안전장치를 검증한다. flow 테스트는 공통 기간의 세 API 동시 반영, 두 목록의 URL cursor 이동, active sync 복원, 단일 차트 action 선택, 분할 최종 종료 하나/별도 부분 종료, 수익·손실의 비청산 문구, 빈 메모와 4,000자 메모 흐름을 검증한다.
