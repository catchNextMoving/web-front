# Bitcoin comparison preview

## Internal identity record / 내부 실명 기록

On 2026-09-08, the owner requested anonymous public copy. The UI title and body now use **A trader / 한 트레이더**. The historical person is **Peter Brandt (피터 브랜트)**. His identity and the contemporary article and original post below remain in this internal document for fact-checking. The case remains the April 2019 Bitcoin outlook. / 사용자 요청으로 화면 제목·본문과 공개 SVG 설명에서 실명을 제외했습니다. 실제 인물과 아래 당시 기사·원문 게시물은 사실관계 확인을 위해 내부 문서에 보존합니다. 사례 자체는 2019년 4월 비트코인 전망으로 유지합니다.

Source: Coin Metrics Community API, daily `PriceUSD`, downloaded 2026-09-08.
https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=PriceUSD&start_time=2013-01-01&end_time=2019-12-31&frequency=1d&page_size=10000

`btc-daily.json` retains the 2013-11-01–2015-12-31 and 2017-11-01–2019-12-31 observations. Generate the SVG offline with `node scripts/home/generate-bitcoin-history-chart.mjs`.

The image is an independent redraw, not Peter Brandt's original chart. It sets the December 4, 2013 and December 16, 2017 daily price peaks to 100 and aligns elapsed calendar days without time warping or smoothing. Both series display -30 through +730 days. The 2017-cycle segment after April 5, 2019 is dashed to distinguish subsequent actual prices from information available when the outlook was published. It does not imply identical paths or reproduce a predictive model.

Contemporary record of the April 5, 2019 outlook:
https://bitcoinist.com/pbitcoin-price-eter-brandt-new-parabolic-advance/
https://twitter.com/PeterLBrandt/status/1114150288007421952

Coin Metrics source license: CC BY-NC 4.0, https://github.com/coinmetrics/data/blob/master/LICENSE and https://creativecommons.org/licenses/by-nc/4.0/ . Attribution was removed from the visible chart on 2026-09-08 and is retained below for traceability. This dataset and generated image are for the local review preview. Before a commercial production release, replace with data licensed for that use or obtain the required permission; the current noncommercial license is not commercial publication clearance.


## Removed UI attribution / 화면에서 삭제한 출처 표시

- Korean: `데이터: Coin Metrics · CC BY-NC 4.0`
- English: `Data: Coin Metrics · CC BY-NC 4.0`
- Former data link: https://coinmetrics.io/community-network-data/
- Korean outlook link: `2019년 당시 전망 살펴보기`
- English outlook link: `Read the April 2019 outlook`
- Former outlook destination: https://bitcoinist.com/pbitcoin-price-eter-brandt-new-parabolic-advance/

The owner requested removal of visible source links on 2026-09-08. Raw-data provenance, transformations, original forecast references, and published license conditions remain documented here. Moving the text to this document does not itself establish that attribution or commercial-use conditions are satisfied. / 화면의 출처와 기사 링크만 삭제했으며 원자료, 가공 방식, 당시 전망 근거 및 공개 이용 조건은 문서에 보존합니다. 문서로 옮긴 것만으로 이용 조건을 충족했다고 판단한 것은 아닙니다.
