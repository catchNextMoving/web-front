# Historical DJIA chart data / 과거 다우지수 차트 데이터

## Source / 출처

Samuel H. Williamson, **Daily Closing Values of the DJA in the United States, 1885 to Present**, MeasuringWorth. Retrieved 2026-09-07.

- Dataset: https://www.measuringworth.com/datasets/DJA/index.php
- Source methodology: https://www.measuringworth.com/datasets/DJA/DowSource.htm
- Public form: POST `https://www.measuringworth.com/datasets/DJA/result.php`, using `monthStartD=1`, `dayStartD=1`, `yearStartD=1929` or `1987`, `monthEndD=12`, `dayEndD=31`, and the matching `yearEndD`.

Only date/closing-value rows belonging to the requested year are retained. The response also supplies a prior-year close, which is excluded. No values are invented, interpolated, or smoothed. / 조회 결과에서 해당 연도의 날짜·종가만 저장했습니다. 함께 반환되는 전년도 종가는 제외했으며, 값을 생성·보간·평활화하지 않았습니다.

- `djia-1929.csv`: 291 observations, 1929-01-02 through 1929-12-31. Includes Saturday sessions present in the source. / 291개 관측치, 당시 토요일 거래 포함.
- `djia-1987.csv`: 253 observations, 1987-01-02 through 1987-12-31. / 253개 관측치.

## Rendering / 렌더링

Run `node scripts/home/generate-home-history-charts.mjs` from the worktree root. It validates source dates, counts, ordering, and known closing values before writing the current `public/images/home/djia-history-artwork.svg`. The earlier two daily SVG exports are retained as supporting assets. The PNG sibling is a raster export of the composed SVG.

실행 시 원자료를 검증하고 현재 사용하는 합성 이미지 `djia-history-artwork.svg`를 생성합니다. 이전 두 일별 SVG는 보조 자료로 보관하며 화면에는 사용하지 않습니다. 같은 이름의 PNG는 합성 SVG를 래스터로 내보낸 파일입니다. 앱은 외부 데이터 조회를 수행하지 않습니다.

The artwork selects the last available close in each Monday–Sunday calendar week, retaining partial boundary weeks (53 points per year). Saturday sessions in 1929 are included. There is no average, invented OHLC candle, or numerical smoothing. Within each chart plate, x follows calendar dates and y uses linear index points (1929: 150–400; 1987: 1,500–3,000). The plates are rotated and layered diagonally; the rear plate is faded and blurred. UI text identifies weekly closes; data attribution is retained in this document.

각 월–일 주의 마지막 관측 종가를 사용하며 연초·연말의 부분 주를 포함해 연도별 53개 점으로 줄였습니다. 1929년 토요일 거래도 포함합니다. 평균·임의 OHLC·수치 평활화는 사용하지 않습니다. 각 이미지 내부는 날짜와 선형 지수 눈금에 대응하고, 그 후 앞뒤 대각선 회전과 겹침·흐림 효과를 적용합니다. 화면에는 주간 종가만 표시하고 데이터 출처는 본 문서에 보관합니다.

## Historical scope / 역사적 범위

### Internal identity record / 내부 실명 기록

On 2026-09-08, the owner requested anonymous public copy. The UI title and body now use **A US hedge fund team / 미국의 한 헤지펀드 운용팀**. The historical people are **Paul Tudor Jones (폴 튜더 존스)**, the trader, and **Peter Borish (피터 보리시)**, the research director. Their identities and the first-person source below remain in this internal document for fact-checking. / 사용자 요청으로 화면 제목과 본문에서 실명을 제외했습니다. 실제 인물과 아래 인터뷰 근거는 사실관계 확인을 위해 내부 문서에 보존합니다.

Borish's first-person account describes comparing the 1921 low with the 1982 low and examining the 1929 peak/pullback/rebound against 1987. These two full-year panels are an independently redrawn view of the actual markets and outcomes, **not a recovered original Tudor chart or an exact recreation of their model**. This provenance is documented here; the long UI explanation was removed at the owner's request.

보리시 본인의 설명에는 1921년 저점과 1982년 저점의 대응 및 1929년 고점·조정·반등과 1987년 흐름의 비교가 나옵니다. 여기의 두 연간 차트는 실제 시장과 결과를 별도로 재구성한 것으로, 당시 튜더의 원본 차트나 모델의 정확한 복제는 아닙니다. 이 구분은 본 문서에 기록하며 긴 화면 설명문은 사용자 요청에 따라 제거했습니다.

- First-person history: https://ritholtz.com/2023/06/transcript-peter-borish/
- 1929 peak cross-check (1929-09-03, 381.17): https://www.federalreservehistory.org/essays/stock-market-crash-of-1929
- 1987 crash cross-check (1987-10-19, −508 points / −22.6%): https://www.federalreservehistory.org/essays/stock-market-crash-of-1987

No third-party chart screenshots, interview excerpts, or AI-generated price paths are used. Data attribution is retained in documentation rather than shown on the page. / 외부 차트 스크린샷·인터뷰 발췌·AI가 만든 가격선을 사용하지 않으며 데이터 출처는 화면 대신 문서에 보관합니다.


## Removed UI attribution / 화면에서 삭제한 출처 표시

Removed from the chart caption on 2026-09-08 at the owner’s request; retained here for traceability. / 2026-09-08 사용자 요청으로 차트 하단에서 삭제하고 본 문서에 보관합니다.

- Korean: `데이터: MeasuringWorth · Samuel H. Williamson`
- English: `Data: MeasuringWorth · Samuel H. Williamson`
- Dataset and author: Samuel H. Williamson, *Daily Closing Values of the DJA in the United States, 1885 to Present*, MeasuringWorth.
- Source: https://www.measuringworth.com/datasets/DJA/
- Published terms checked 2026-09-08: nonprofit educational use with proper credit; other permission requires contacting the provider. Removing the visible caption is a presentation change, not proof of commercial-use clearance. / 공개 조건은 적절한 출처 표시를 수반한 비영리 교육용 이용이며 기타 이용은 별도 허락을 안내합니다. UI 삭제는 상업적 이용 권리 확보를 의미하지 않습니다.
- Bitcoin data and the removed contemporary-outlook link: see [BITCOIN.md](./BITCOIN.md).
- Section 3 CLOUSDT/MAGMAUSDT candle provenance and rendering: see [RECENT_CASES.md](./RECENT_CASES.md).
