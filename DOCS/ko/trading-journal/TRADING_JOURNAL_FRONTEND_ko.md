# Binance USDⓈ-M 매매일지 프론트엔드

## 상태

- 프론트엔드 구현: 현재 확정 계약 범위 완료
- 백엔드 기준: Weasel의 trading-journal controller/response DTO와 `DOCS/ko/trading-journal/frontend-api_ko.md`
- 검색/분석 서버 의존성: 없음
- 차트: 기존 `lightweight-charts` 재사용, 신규 의존성 없음

백엔드 없이 흐름을 확인할 때만 `VITE_TRADING_JOURNAL_FIXTURES=true`를 사용한다. 운영에서는 이 플래그를 설정하지 않는다.

## 전체 보관 현황과 기간별 매매 통계

기존 `매매일지 등급` 카드의 체결·금융 원장 보관 항목에 `현재 보관 수 / 한도`를 표시한다. 현재 값은 `storedFills`(전체 체결)와 `storedFinancialEvents`(선물 income 원장 + 실제 Wallet 입출금), 한도는 `limits.maxFills/maxLedgerEvents`다. 이 값은 기간·심볼·숨김 필터와 무관한 현재 보관량이며, 개별 동기화의 `imported*` 건수와 분리한다. 최초 연결 응답으로 표시하고, 작업 시작·복원·폴링 응답에 보관 건수가 있으면 갱신한다. 완료·부분완료·실패 후 연결 재조회로 보존 정리 결과를 반영한다. 한도를 넘는 값도 그대로 표시하며, 구버전 응답에 현재 건수가 없으면 기존 한도만 표시한다. 금융 원장에 포함되는 내역은 항목의 tooltip으로 안내한다.

기간 선택 아래 금융 요약과 누적 차트 사이에 `매매 통계` 행을 배치한다. 데스크톱에서는 기간 요약과 같은 높이의 전체·롱·숏 카드 3개를 한 줄로 표시한다. 각 카드 안에 횟수와 승률을 함께 담고, 좁은 화면에서는 카드를 세로로 배치한다. 각 승률 옆 작은 원형 파이는 승리 비율을 방향별 색으로, 나머지를 중립색으로 표시한다. 별도 정보 아이콘 대신 `매매 통계` 제목을 기간 요약과 같은 글꼴·폭으로 맞추고, 제목의 마우스 hover 또는 키보드 focus로 집계 기준·빈 기간·다른 자산 수수료 미반영 안내 tooltip을 연다. 기존 `/summary`의 `tradeStatistics.total/longTrades/shortTrades`에서 매매 횟수와 승률을 사용하므로 모든 기간 선택과 함께 갱신된다. 통계는 `[from,to)`에 최종 청산된 포지션 1개를 매매 1회로 세며, 열린 포지션은 제외한다. 숨김·중요 거래를 포함하고 목록의 심볼·방향·결과 필터에 영향을 받지 않는다. 목록은 진입일 기준이므로 목록 개수와 통계는 다를 수 있다. 수수료·펀딩을 반영한 `netPnl`로 승패를 판정하고 본전도 승률 분모에 포함한다.

서버의 `winRate`는 0~100 퍼센트 숫자이며 100을 다시 곱하지 않는다. 거래가 없는 그룹은 `0`회·승률 `—`, 거래가 있으나 승리가 없으면 `0%`로 표시한다. `incompleteFinancialTradeCount > 0`이면 다른 자산 수수료의 미반영 안내를 표시한다. 기간 갱신 중 이전 통계 숫자는 `—`로 바꾸고, 조회 실패 시 재시도 버튼을 제공한다. 구버전 요약에 `tradeStatistics`가 없으면 해당 영역을 표시하지 않는다. 실제 데이터 표시는 백엔드 보관 건수·매매 통계 계약 배포가 필요하다.

매매 횟수 옆에는 각 그룹의 `winningTradeCount/losingTradeCount`를 `n승 / m패`로 표시한다. 본전은 총 매매 횟수와 승률 분모에는 포함하지만 승리·패배 수에 더하지 않는다. 기간 갱신 중에는 이전 승패 건수를 숨긴다. 설명은 직접 만든 tooltip 하나만 제공하며 제목 버튼에 브라우저 기본 `title` tooltip을 중복 설정하지 않는다.

## 경로와 소유권

- `/`: 차트 검색 공개 랜딩
- `/chart-search`: `/`로 리다이렉트
- `/trading-journal/intro`: 공개 매매일지 랜딩. 자금 차트·거래 횟수 달력과 ETH·BTC 실제 1시간봉 위 가상 거래 시나리오를 보여주며 CTA는 `/trading-journal`로 이동
- `/trading-journal/setup-guide`: 로그인 없이 열 수 있는 Binance API 키 발급·등록 가이드. 연결 카드의 노란 글자 링크로 진입
- `/trading-journal`: 연결·동기화, 매매일지 등급·현재 보관량·보존 한도, 기간 손익·매매 통계, 연간 거래 캘린더, 중요/숨김 상태가 적용된 포지션 간편/상세 목록, 심볼 손익·원장 이벤트·실제 입출금 목록
- `/trading-journal/:episodeId`: 중요/숨김 상태, 메모, order 기반 action navigator, 선택 action 공용 차트
- `src/modules/trading-journal/api`: 확정 wire DTO, adapter, HTTP/fixture client
- `src/modules/trading-journal/model`: 연결·동기화, 기간 요약, 포지션·숨김 그룹, 원장·입출금 조회 훅과 mutation
- `src/modules/trading-journal/components`: 캔들·누적 변화 차트, 랜딩 그래픽과 Binance 봉 기반 가상 거래 UI 및 반응형 스타일
- `src/modules/trading-journal/pages`: 라우트 조합과 URL 상태

랜딩의 ETHUSDT·BTCUSDT 캔들은 Binance USDⓈ-M `/fapi/v1/klines`에서 2026-09-22~24의 마감된 1시간봉을 받아 정적 데이터로 보관한다. 진입·추가 진입·전체 종료는 선택한 봉의 종가와 마감 시각에 가상 체결을 배치한 시나리오이며, 수량·손익도 가상이다. 예시 수수료는 고정 0.04%로 계산한다. 런타임에 Binance API를 호출하거나 실제 계정 거래를 표시하지 않는다.

자금 흐름 예시의 유입·유출 원은 총 4개(유입 2개, 유출 2개)이며, 각 원 위쪽 옆에 방향과 금액을 표시하는 사각형 카드를 항상 보여준다. 예시 유입 합계는 +7,640 USDT, 유출 합계는 −5,920 USDT로 상단 요약과 일치한다. 모바일에서는 차트만 가로 스크롤해 설명 카드가 잘리지 않도록 한다.

자금 흐름 예시의 유입·유출 원은 총 4개(유입 2개, 유출 2개)이며, 각 원 위쪽 옆에 방향과 금액을 표시하는 사각형 카드를 항상 보여준다. 예시 유입 합계는 +7,640 USDT, 유출 합계는 −5,920 USDT로 상단 요약과 일치한다. 모바일에서는 차트만 가로 스크롤해 설명 카드가 잘리지 않도록 한다.

매매일지 개요 상단의 거래 유형 탭은 현재 `선물`만 선택되며 `현물`은 준비 중으로 비활성화한다. 연결·요약·캘린더·목록은 모두 선물 탭에 속하고, 현물 API 요청이나 URL 상태는 아직 만들지 않는다. 한국어·영어로 현재 선물 거래내역만 이용 가능하다는 안내를 표시한다.

## API 키 등록 안내와 조회 잠금

연결 카드에는 API Key와 API Secret을 각각 암호화해 저장하며, 등록한 Secret을 화면이나 API 응답에 다시 표시하지 않는다는 문구를 제공한다. 백엔드의 두 값에 대한 AES-GCM 암호화 구현을 기준으로 안내하며, 프론트가 브라우저 저장소에 키를 저장하지 않는다.

공개 가이드는 웹·앱 경로를 전환해 Binance 공식 안내 캡처 6장을 보여주고, System generated (HMAC) 선택, 보안 인증, 읽기 전용 권한 설정, 서비스 등록을 안내한다. 캡처 출처·확인일·안내 갱신일과 화면 차이 가능성을 표시한다. 직접 촬영한 최신 앱 화면으로 소개하지 않는다. 이미지 원본 URL은 `public/images/binance-api-guide/README.md`에 기록한다.

`GET /connection`이 성공하고 연결 객체가 존재할 때만 기간 요약·캘린더·포지션·심볼 손익·원장·입출금 요청을 시작한다. 연결 확인 중, 미등록, 연결 조회 실패 상태에서는 하단 전체를 `disabled` fieldset과 `inert`로 잠그고 흐리게 표시한다. 노란 안내 영역은 잠금 밖에 있어 보조 기술로도 읽을 수 있다. 연결 등록 시 활성화하고 연결 해제 시 다시 잠그며 이전 포지션·캘린더 데이터를 표시하지 않는다. 미등록 상태에는 조회 오류 대신 등록 안내를 표시한다. 동기화 종료 후 캘린더도 다른 거래 데이터와 함께 새로 조회한다.

## 확정 API

모든 경로는 `/api/v1/trading-journal` 아래에 있고 로그인 세션과 SPA CSRF 계약을 사용한다.

| Method | Path | 프론트 동작 |
| --- | --- | --- |
| `POST` | `/connection` | API key/secret 연결 후 최초 sync 시작 |
| `GET` | `/connection` | fingerprint, 연결 상태, 마지막 동기화, `activeSyncId/lastSyncId`, 별도 `historyBackfill`, `journalTier`, `limits`, `storedFills/storedFinancialEvents` 표시·복원 |
| `DELETE` | `/connection` | credential 연결 해제. 가져온 데이터와 메모는 유지 |
| `POST` | `/sync` | `202` 최근 내역 동기화 시작; 월 대기 과거 작업을 재개하지 않음 |
| `POST` | `/sync/history` | 실패한 과거 수집 수동 재시도 |
| `GET` | `/sync/{syncId}` | `QUEUED/RUNNING/WAITING_RATE_LIMIT` 동안 3초 간격 polling, `PARTIALLY_COMPLETED`는 부분완료로 표시하고 폴링 종료; 보관 건수가 있으면 갱신 |
| `GET` | `/episodes?page=1&size=10&from=&to=&symbol=&positionSide=&outcome=&important=&visibility=&includePreview=` | 숫자 페이지 기반 포지션 목록. 간편보기는 preview를 생략하고 상세보기는 `includePreview=true`로 최대 120봉 미리보기를 요청 |
| `GET` | `/episodes/calendar?year=&groupTimeZone=&symbol=&positionSide=&outcome=&important=&visibility=` | 연간 날짜별 거래 수와 자산별 순손익 및 날짜 조회용 `fromEpochMs/toEpochMs` |
| `GET` | `/episodes?from=&to=&limit=10&cursor=&...&visibility=HIDDEN` | 날짜/주 그룹 안의 숨김 거래를 조회하는 legacy cursor 목록. 숫자 `page/size`와 섞지 않음 |
| `GET` | `/episodes/hidden-counts?...&groupTimeZone=` | 현재 포지션 필터와 동일한 조건의 숨김 거래를 브라우저 IANA timezone의 진입일별로 집계 |
| `GET` | `/episodes/{id}?includeEventCharts=false` | 원본 fill과 표시용 action 차트. 원본 이벤트 차트는 전송하지 않음 |
| `PATCH` | `/episodes/{id}` | `important`/`hidden` 부분 업데이트와 중요 거래 사용량 수신 |
| `PATCH` | `/episodes/{id}/memo` | `{"memo":"..."}`, 최대 4,000자, 성공 `204` |
| `GET` | `/summary?from={epochMs}&to={epochMs}` | 날짜 지정 기간 손익·일별 누적 변화와 전체·롱·숏 `tradeStatistics` |
| `GET` | `/summary` | 현재 계정에 보관된 전체 기간의 손익·일별 누적 변화와 전체·롱·숏 `tradeStatistics` |
| `GET` | `/summary/symbols` | 보유 중인 전체 종료 에피소드의 심볼·손익 자산별 총 이익·총 손실·순손익 |
| `GET` | `/ledger?page=1&size=10&from=&to=&eventType=` | 숫자 페이지 기반 원장 목록. `from/to`는 `historyDate` 선택 시에만 전달 |
| `GET` | `/wallet-transactions?page=1&size=10&from=&to=&direction=` | 실제 crypto 입출금 목록. `direction`은 `DEPOSIT\|WITHDRAWAL`이며 주소 필드는 응답·화면에 없음 |

`POST /connection` 또는 `POST /sync`가 `422 BINANCE_API_KEY_UNSAFE_PERMISSIONS`를 반환하면 `details.enabledPermissions`의 활성 Binance 권한 필드명을 표시하고 거래·출금·자금 이동 권한을 끈 뒤 다시 시도하라고 안내한다. 실행 중 권한이 바뀌어 `GET /sync/{syncId}`가 `FAILED`, 같은 `errorCode`, 최상위 `enabledPermissions`를 반환해도 같은 안내를 우선 표시한다. `BINANCE_API_KEY_PERMISSION_CHECK_FAILED` 또는 `BINANCE_API_KEY_PERMISSIONS_INVALID`는 안전함을 확인한 결과가 아니므로 권한을 확인하지 못했다고 알리고 재시도를 안내한다. 알 수 없는 오류는 기존 일반 오류 안내를 유지한다.

표시 상태 변경은 `PATCH /episodes/{id}`에 `{"important":boolean}` 또는 `{"hidden":boolean}`만 JSON으로 전송한다. 공통 세션 전송기는 `credentials: include`와 `XSRF-TOKEN` 기반 `X-XSRF-TOKEN` 헤더를 적용한다. 성공 응답은 `episodeId`, 최종 `important`·`hidden`, `importantUsage`를 포함해야 하며, 중요 거래 무료 한도 초과는 `409 TRADING_IMPORTANT_EPISODE_LIMIT_EXCEEDED`여야 한다.

기간 요약은 기본 1개월이며 `1개월/3개월/6개월/1년/3년/전체` 프리셋과 사용자 지정 범위를 제공한다. 날짜가 있는 선택 범위는 `summaryFrom`, `summaryTo`, `summaryRange` URL 상태로 보존하고 사용자 지정 범위는 최장 3년을 넘지 못한다. UI의 종료일은 포함으로 표시하며 요청 직전에 시작일 UTC 00:00과 종료일 다음 날 UTC 00:00의 exclusive epoch milliseconds로 변환한다. `전체`는 `summaryRange=all`만 남기고 날짜 입력을 비우며 `GET /summary`를 `from/to` 파라미터 없이 호출한다. 서버가 현재 계정의 보관 정책에 맞는 전체 범위를 정해 응답하므로, 아직 동기화하지 않은 과거 데이터를 새로 수집하는 기능은 아니다. 선택 범위는 요약에만 적용하며 목록 요청과 페이지 상태를 바꾸지 않는다.

기간 선택과 기간 요약은 하나의 카드에 배치한다. 프리셋을 누르면 시작일·종료일 입력값도 함께 갱신하며, URL의 기간 쿼리만 바뀔 때는 페이지를 위로 이동시키지 않는다. 요약을 새로 불러오는 동안에는 직전 요약을 유지한다. 누적 변화 차트는 카드 폭을 채우고 제목·양 끝 날짜·오른쪽 USDT 축을 SVG 안에 표시한다. 마우스 또는 키보드 포커스는 가장 가까운 지점을 선택해 날짜와 누적 금액을 보여준다. 일별 입금과 출금은 순액으로 합치지 않고 각각 초록·빨강 마커로 표시하며, 같은 날 둘 다 있으면 두 마커와 금액을 따로 보여준다.

포지션·원장·실제 입출금은 기본 전체 기간을 각각 `page`, `ledgerPage`, `walletPage`로 조회하며 한 페이지는 10개다. 활성 탭의 목록만 요청하고 탭으로 돌아오면 해당 목록을 다시 조회한다. 응답의 non-null `items,page,size,totalItems,totalPages,hasPrevious,hasNext`를 화면 페이지 모델로 사용하고 페이지 번호는 `1~10`, `11~20`처럼 최대 10개씩 표시한다. 탭 전환 또는 해당 목록 필터 변경은 대상 페이지를 1로 되돌리고, 세 목록의 페이지는 서로 독립적이다. 서버는 범위를 벗어난 요청 page와 정상 total을 함께 반환하므로 화면은 마지막 유효 페이지 또는 1로 복구한다. 숫자 페이지 요청에는 cursor/limit를 보내지 않는다.

`historyDate`는 요약 범위와 독립적인 매매내역 날짜 URL 상태다. 연간 캘린더는 탭 위에 항상 표시하고, 포지션 날짜를 선택하면 캘린더 응답의 exclusive `fromEpochMs/toEpochMs`를 `/episodes`에 전달한다. 캘린더는 요일 전체, 거래 횟수, 해당 날짜의 순손익 부호에 따른 색과 즉시 뜨는 상세 정보를 표시한다. 손익 자산이 섞여 하나의 합계를 낼 수 없는 날짜는 임의로 합산하지 않는다. 다른 탭으로 전환하면 날짜 선택을 해제한다. 원장과 입출금의 날짜 입력은 브라우저 로컬 자정부터 다음 날 로컬 자정까지 exclusive `from/to`를 사용한다. 날짜 적용·해제는 대상 목록 페이지를 1로 초기화한다. 포지션의 `symbol`, `positionSide(BOTH|LONG|SHORT)`, `outcome(PROFIT|LOSS|BREAKEVEN)`, 원장의 `eventType(FUNDING_FEE|FUTURES_WALLET_TRANSFER|OTHER)`, 입출금의 `walletDirection(DEPOSIT|WITHDRAWAL)`도 URL 상태다.

포지션 보기 모드는 `전체 거래`, `중요 거래만 보기`, `숨김 거래`를 URL의 `episodeMode`로 보존한다. 전체 거래는 `visibility=VISIBLE`, 중요 거래는 `important=true&visibility=VISIBLE`, 숨김 거래는 `visibility=HIDDEN`을 사용하며 모드 변경 시 포지션 페이지를 1로 초기화한다. 별·눈 아이콘만 있는 독립 버튼으로 중요/숨김 상태를 전환하며 두 버튼 모두 접근성 레이블·tooltip·`aria-pressed`를 제공하고 카드 이동을 막는다. 요청은 서로 독립적인 `PATCH /episodes/{id}`이고 에피소드별 pending 동안 재입력을 막는다. 변경은 먼저 화면에 반영하고 실패 시 이전 상태로 되돌리며, 무료 100개 한도 `409 TRADING_IMPORTANT_EPISODE_LIMIT_EXCEEDED`는 일반 네트워크 오류와 분리해 안내한다. 성공 후 목록·캘린더·날짜별 숨김 개수를 다시 조회하고 마지막 카드가 사라져 현재 페이지가 비면 기존 페이지 보정 규칙을 적용한다.

캔들 미리보기 카드 배경은 단색으로 표시한다. 가로 격자는 SVG 차트 내부의 세 줄만 사용하며 카드 전체에 반복 배경선을 겹치지 않는다.

`episodeView`는 간편보기·상세보기 상태를 URL에 보존하므로 상세 경로에서 돌아와도 이전 목록 형태가 유지된다. 두 보기는 같은 `/episodes`를 사용하며 총 진입 명목금액 `entryNotional`과 `direction` 기반 롱/숏을 표시한다. 간편보기는 명목금액→진입/종료 시각→진입/종료가→Net PnL 순으로 표시하고, 상세보기는 서버가 내려준 최대 120봉 캔들 미리보기 및 5m/1h/4h/1d/1w 봉 간격을 표시한다. 열린 거래는 종료·종료가·최종 손익을 `-`로 표시한다. 보유 시간은 프론트에서 진입/종료 시각의 차이로 계산해, 1시간 미만은 초까지, 1시간 이상은 분까지, 1일 이상은 소수 첫째 자리의 일 단위로 보여준다. 포지션 카드는 포인터·Enter·Space로 상세 경로를 열며, 중요/숨김 버튼은 카드 이동을 막고 해당 동작만 수행한다. 종료 시각이 없는 포지션은 `미실현` 배지를 표시하고, 카드 그룹은 항상 진입 시각을 기준으로 한다.

포지션 에피소드 목록은 숫자 페이지를 10개씩 묶어 표시한다. 이전과 다음은 인접한 묶음의 첫 페이지로 이동하므로 12·18페이지의 다음은 21페이지다. <<와 >>는 첫 페이지와 마지막 페이지로 이동한다. 원장과 입출금 목록은 기존대로 한 페이지씩 이동한다. 기존 서버의 page, size, totalPages 응답만 사용한다.

브라우저의 `Intl.DateTimeFormat().resolvedOptions().timeZone`을 포지션 그룹의 단일 timezone으로 사용하며 값이 없으면 `Asia/Seoul`로 대체한다. 선택 날짜의 `from/to`, 카드·그룹의 `openedAt`, 상세 진입·종료 시각, action·차트 마커의 정확한 체결 시각, `hidden-counts.groupTimeZone`, 날짜/주 cursor 범위를 모두 이 zone으로 계산한다. DST 날짜는 고정 24시간을 더하지 않고 다음 local calendar 자정을 다시 변환한다. 주별 보기에서는 서버의 일별 count를 월요일 시작 주 키로 합산한다.

날짜·주 footer의 숨김 목록은 숫자 페이지가 아니라 최대 3년 범위를 허용하는 legacy cursor 모드로 10개씩 조회하고 `nextCursor`로만 더 본다. 서버가 `TRADING_JOURNAL_POLICY_RANGE_EXCEEDED`와 `earliestAllowedAt`을 반환하면 cutoff가 요청 중 전진해도 안전하도록 5초 여유를 더한 값으로 `from`만 clamp하여 정확히 한 번 재시도하며, 성공한 실제 범위는 그룹 상태에 보존해 다음 cursor·새로고침·네트워크 오류 뒤 재시도도 동일한 `from/to/cursor` filter를 사용한다. mutation 성공 후 열린 패널은 기존 offset을 이어가지 않고 cursor 첫 페이지부터 함께 다시 조회해 숨김 추가·해제·중요 필터 변경 뒤 누락과 중복을 막는다. 선택 날짜에서는 보이는 거래가 0개여도 hidden count의 그룹을 합쳐 footer를 렌더한다. 숫자 페이지는 직전 페이지의 마지막 날짜/주 그룹을 경계로 함께 조회해, 앞 페이지가 공유 그룹을 소유하고 첫·중간·마지막 페이지의 hidden-only 날짜/주가 정확히 한 번만 귀속되도록 한다. 보이는 거래가 전혀 없는 일반 목록은 전체 숨김 개수와 전용 `숨김 거래` 보기 이동을 제공한다.

`GET /connection`의 `journalTier`와 `limits`가 매매일지 보존 정책의 단일 진실 원천이다. 인증 사용자의 검색 등급인 `accountTier`와 결합하거나 관리자 역할을 프론트에서 추론하지 않는다. 서버의 6년 정책에서 `FREE`는 최근 3년·fills 50,000개·금융 이벤트 100,000개, `PAID`(ADMIN의 effective tier 포함)는 최근 6년·fills 150,000개·금융 이벤트 300,000개다. 프론트는 서버가 응답한 값을 표시하고, 6년 유료 정책일 때만 아카이브 한도 안내를 표시한다. 등급 변경만으로 기존 데이터를 즉시 복구하거나 정리하지 않으며, 범위 밖·한도 초과 데이터 정리는 다음 동기화에서 적용된다. 정책 범위 초과 `400 TRADING_JOURNAL_POLICY_RANGE_EXCEEDED`의 details에는 `journalTier`, `historyYears`, `maxFills`, `maxLedgerEvents`, `earliestAllowedAt`이 온다. 현재 connection 응답은 사용량 count를 제공하지 않으므로 화면은 서버가 준 한도만 표시한다.

날짜별 거래의 연도 탐색은 포지션·원장·입출금의 페이지와 독립적이다. 연도 선택은 달력만 다시 조회하고 `historyDate`, `page`, `ledgerPage`, `walletPage`를 변경하지 않는다. 일별 필터가 있으면 해당 날짜의 서버 제공 조회 경계는 별도 달력 상태로 유지하므로 다른 연도를 탐색해도 현재 목록을 유지한다. 날짜를 직접 선택하거나 일별 보기를 해제하면 기존대로 포지션 페이지를 1로 초기화한다.

## 월별 매매 달력

연간 날짜별 거래와 목록 탭 사이에 기본 접힘 상태로 표시한다. 펼쳤을 때만 기존 `GET /episodes/calendar`를 `outcome=PROFIT` 및 `outcome=LOSS`로 각각 조회한다. 백엔드가 확정한 결과를 이용하므로 종료된 포지션만 승·패로 집계하며, 날짜는 기존 API와 동일하게 진입일이다. 두 응답의 `episodeCount`로 승·패를 구하고 `netPnlByAsset`을 같은 자산끼리 더해 일별 순손익을 표시한다. 보합 포지션의 순손익은 0이며 진행 중 포지션은 이 집계에 포함하지 않는다. 다른 자산의 금액을 하나로 합산하지 않으며 양·음이 섞이면 중립 배경과 자산별 색상을 사용한다.

월 이동·이번 달·월 입력은 포지션 페이지, 날짜 필터, 연간 달력 연도, 요약 기간을 변경하지 않는다. 같은 연도 안에서는 받은 데이터를 재사용하고 연도가 바뀌면 두 집계를 다시 조회한다. 심볼·포지션·중요/숨김 필터는 공유하지만 결과 필터는 승·패 양쪽을 보여주기 위해 별도로 고정한다. 미등록 상태에서는 잠금 처리하며 요청하지 않는다. 조회 실패 시 금액을 임의로 채우지 않고 다시 불러오기를 제공한다. 정책 범위 밖 날짜는 조회 범위 밖으로 표시한다.

## 동기화 표시

`QUEUED`, `RUNNING`, `WAITING_RATE_LIMIT` 동안 연결 해제 버튼을 비활성화하고 해제 API 요청도 차단한다. 연결 응답의 `activeSyncId`가 있지만 상태 복원이 끝나지 않았거나 실패한 경우에도 차단한다. 완료·실패·월간 한도 대기 상태에서는 다시 해제할 수 있다.

동기화는 서버가 사용자 거래일지 등급에 맞춰 정한 범위를 처리한다. 기존 `TRADE/INCOME`과 별개로 실제 입출금 `DEPOSIT/WITHDRAWAL` window가 있다. 프론트는 고정 개수를 추론하지 않고 Sync DTO의 전체 진행률을 상단 한 줄과 진행 바로 표시한다. 현재 처리 중인 window의 종류·상태만 요약하며 작업 수만큼 카드를 만들지 않는다. 진행 중에는 페이지를 떠나도 서버에서 계속 처리된다고 안내한다. 완료 후 진행 UI는 사라지고, `REQUEST_UNCERTAIN`·`FAILED`는 첫 오류의 공개 코드와 확인이 필요한 작업 수를 간결하게 남긴다.

- `QUEUED`, `RUNNING`, `WAITING_RATE_LIMIT`, `WAITING_QUOTA`, `PARTIALLY_COMPLETED`, `COMPLETED`, `FAILED`
- 고정된 `from/to`
- `type(INITIAL|INCREMENTAL|BACKFILL)`
- `importedFills`, `importedLedgerEvents`, `importedDeposits`, `importedWithdrawals`
- `completedWindows / totalWindows` 기반 determinate progress
- 각 window의 `kind`, `from/to`, `status`, `attemptCount`, `errorCode`

`WAITING_RATE_LIMIT`는 실패나 월간 아카이브 한도 대기가 아니다. 같은 `syncId`를 3초 간격으로 계속 폴링하고 요청 한도 대기 중·자동 재개 예정으로 표시한다. 새 동기화/수동 재개 버튼은 숨기고 진행률을 유지한다. `retryAt`은 UTC ISO 형식의 다음 서버 재개 시도 시각이며 완료 예정 시각이 아니다. 유효한 시각은 브라우저 시간대로 표시하고 null·누락·잘못된 시각은 생략한다. `BINANCE_RATE_LIMIT_WAIT`, `BINANCE_IP_BANNED`, `BINANCE_RATE_LIMIT_COORDINATOR_UNAVAILABLE`, `TRADING_SYNC_WORKER_BUSY`는 이 상태에서 일반 실패 경고로 표시하지 않는다. 새로고침 시 `activeSyncId`로 대기 작업을 복원한다.

`GET /connection`의 `activeSyncId`가 있으면 실행 중인 작업을 복원하고, 없으면 `lastSyncId`로 최근 사용자 실행 결과를 복원한다. 구형 `resumableSyncId`는 복원에 사용하지 않는다. `PARTIALLY_COMPLETED`는 이번 실행의 종료이며 “부분완료”로 표시한다. 진행바와 폴링을 종료하고 연결·목록·요약·달력을 갱신한다. POST 시작 응답이 이미 부분완료여도 동일하게 갱신한다.

별도 `historyBackfill={syncId,status,remainingWindows,retryAt}`의 `WAITING_QUOTA`는 과거 수집 대기 안내로 표시한다. 남은 수집 구간 수와 사용자 시간대로 변환한 자동 재개 예정 시각을 표시하고, 완료 예정 시각이 아님을 안내한다. 유효하지 않거나 없는 시각은 생략하며 구간 수를 거래 건수·연수로 해석하지 않는다. 이 대기 상태만으로 “지금 동기화”를 막지 않는다. 버튼은 항상 기존 `POST /sync`로 최근 내역을 갱신하며 “동기화 이어서 진행”으로 바꾸지 않는다. 과거 수집이 `FAILED`이면 별도의 재시도 버튼으로 `POST /sync/history`를 호출한다. 과거 작업이 `QUEUED/RUNNING/WAITING_RATE_LIMIT`이면 실제 진행 중이므로 `activeSyncId`를 복원하고 새 동기화 및 연결 해제를 차단한다.

진행 중 조회의 네트워크 오류·타임아웃·429·502/503/504는 최대 3회 간격을 늘려 재시도한다. 다른 오류나 재시도 소진은 상태 재조회 버튼을 표시한다. Binance 체결·income archive의 월 한도 이후 남은 과거 구간은 서버가 자동 수집한다. 최근 89일 신규 거래 보충은 이 아카이브 한도를 사용하지 않지만 일반 REST 한도가 없다는 뜻은 아니다. 작업 내부 진행률이나 정확한 완료 시각은 추정하지 않는다.

## DTO adapter와 차트

`TradingJournalResponses`를 그대로 wire 타입으로 정의하고 화면 모델에서만 이름을 정규화한다.

- `commission → fee`, `fundingFee → funding`, `outcome → result`
- 상세 응답의 nullable `memo`는 편집 모델에서 빈 문자열로 정규화
- 목록 DTO의 `averageEntryPrice`, `averageExitPrice`, `fillCount`, `entryNotional`을 카드에 표시한다. 가격은 일반적으로 소수 3자리에서 반올림하고, 0.1 미만은 선행 0 뒤의 유효 소수 3자리가 사라지지 않도록 정밀도를 확장한다.
- 목록·상세 DTO의 additive `important`, `hidden`을 화면 상태로 보존하며 구형 fixture/응답은 `false`로 안전하게 정규화
- 상세는 백엔드의 표시 전용 `actions`를 우선 사용한다. `actions`가 아직 없는 구형 응답의 `events`는 adapter에서만 이벤트 순서를 보존한 연속 run으로 집계한다.
- 구형 fallback도 시간 간격이나 전역 `orderId`로 병합하지 않는다. 같은 시각이어도 다른 `orderId`는 별도 action이며, 연속된 같은 `orderId`와 같은 진입/종료 계열만 한 action이 된다. 첫 주문의 `INITIAL_ENTRY + SCALE_IN` 분할 체결은 `INITIAL_ENTRY`를 유지하고, 뒤에 다시 나타난 같은 주문 ID는 새 run으로 남긴다.
- 한 action의 가격은 `allocatedQuantity × fill.price` 수량가중 평균, 시각은 마지막 체결 시각, `fillCount`는 원본 체결 수다.
- `PROFIT/LOSS/BREAKEVEN`은 각각 `수익/손실/보합`으로만 표시한다. 명시적 청산 사유 필드가 없는 현재 계약에서는 강제청산을 추론하지 않는다.
- `charts` record를 화면용 배열로 변환
- candle `openTimeEpochSeconds`는 그대로 사용
- marker `executedAtEpochMs`는 밀리초를 보존

상세 상단에는 Binance 시장 이름 옆에 수익·손실 상태를 표시한다. 액션 차트와 요약을 먼저 보여준 뒤 포지션 메모를 하단에 둔다. 중요·숨김 상태 저장 성공 시 별도의 성공 문구를 띄우지 않고, 실패 안내는 유지한다.

차트 정책은 다음과 같다.

- 상세에는 공용 차트 인스턴스 하나만 두고 `진입`, `추가 진입 N`, `부분 종료 N`, `전체 종료` navigator로 action을 선택한다. navigator는 차트 바로 아래에서 시작·종료 양 끝점과 중간 액션을 한 줄의 점과 선으로 표시하며, 시간 순서·방향키/Home/End 이동·모바일 가로 스크롤을 지원한다.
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

차트는 최초 진입부터 현재 선택한 action까지의 모든 landmark를 해당 캔들이 존재할 때 함께 병합해 표시한다. 원본 차트 marker와 landmark의 중복만 action ID로 제거하므로, 서로 다른 action의 종류·시각·가격이 같아도 각각 남는다. 같은 캔들에 둘 이상의 action이 있으면 point를 작은 가격 오프셋으로 분리하지만 범례에는 원래 체결가를 보존한다. 상세 경로의 episode ID가 바뀌면 이전 거래의 메모·버튼·차트 상태를 버린 뒤 새 거래를 불러온다. 일중 차트에는 KST 오전 9시에 새로 시작되는 봉마다 점선 세로 경계선을 표시한다.

## 금융 의미와 원장 화면

summary의 `deposits/withdrawals`는 온체인 입출금이 아니라 USD-M Futures wallet transfer의 부호 방향이다. 화면에는 각각 `선물 지갑 유입`과 `선물 지갑 유출`로 표시해 별도 `실제 입출금` 탭과 구분한다. 누적 변화 차트의 오른쪽 Y축은 가격이 아닌 누적 순변화 USDT 금액 눈금을 항상 표시한다. 원장 탭은 `/ledger`의 개별 이벤트를 숫자 페이지로 조회하고 `eventType`, `incomeType`, `asset`, `symbol`, `amount`, `occurredAt`, `transactionId`를 표시한다. `FUTURES_WALLET_TRANSFER`는 Binance 내부 Futures 지갑 이동이며 온체인 입출금으로 표현하지 않는다.

캘린더 아래 두 번째 탭의 심볼별 손익은 `/summary/symbols`를 사용하며, 목록의 날짜·중요·숨김 필터와 무관한 보유 범위 전체의 종료 에피소드를 집계한다. 심볼과 손익 자산별 종료 거래 수, 양의 순손익 합인 총 이익, 음의 순손익 절댓값인 총 손실, 부호 있는 순손익을 표시한다. 다른 자산 수수료 등으로 완전하지 않은 에피소드 수는 별도 경고로 보여주며, 서로 다른 손익 자산은 합산하지 않는다.

실제 crypto 입출금은 별도 입출금 탭에서 `/wallet-transactions`를 조회한다. 화면은 방향, 자산, 금액, 출금 수수료, 네트워크, 정규화된 상태, 발생 시각, 완료 시각을 표시한다. 입금의 수수료는 `0`으로 추정하지 않고 nullable `withdrawalFee`를 `—`로 표시한다. 백엔드 응답에 주소·주소 태그·출처 주소는 없으며 프론트 adapter와 UI에도 추가하지 않는다. `recordId`, `statusOriginal`, `txId`는 wire 계약에 존재하지만 현재 화면에서는 표시하지 않고, 상태는 `statusNormalized`를 한국어·영어 메시지로 변환한다.

`financialsComplete=false`일 수 있고 다른 자산 수수료는 `commissionByAsset`에 남는다. Hedge funding 배분은 거래소가 제공한 정확한 position-side 귀속이 아니라 당시 절대 수량 비율의 결정적 추정이다.

## 검증

```powershell
npm.cmd run test:trading-journal
npm.cmd run test:architecture
npm.cmd run lint
npm.cmd run build
```

API 테스트는 숫자 페이지와 `important/visibility` 직렬화, page/size가 없는 hidden cursor와 `nextCursor`, timezone 숨김 count, 플래그 PATCH/사용량과 기존 wire adapter를 검증한다. 기간·페이지 테스트는 IANA timezone 자정 및 DST 경계, 목록·상세·action 시각의 timezone 일치, 일별·주별 첫·중간·마지막 페이지 hidden-only 그룹의 무중복 귀속과 기존 기간 계약을 검증한다. flow 테스트는 cutoff 전진에도 성공하는 일·주 cursor의 5초 여유 단 1회 clamp, 다음 cursor 네트워크 실패 후 저장된 range·cursor·누적 항목으로 재시도, 직전 numeric 페이지 경계 조회, 열린 패널의 hide/unhide/important 후 첫 페이지 재동기화, visible 0/hidden N 날짜 그룹 복구, 빈 페이지 보정, 비활성 탭 지연 조회, 동기화 상태 재시도, 상세 경로 변경 시 이전 거래 제거를 검증한다. 차트 테스트는 같은 시각·가격의 서로 다른 action marker가 모두 남는지도 확인한다.
