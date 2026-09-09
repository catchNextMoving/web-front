# Recent market comparisons / 최근 시장 비교 사례

## CLOUSDT and MAGMAUSDT

- Exported 2026-09-08 from the operating server PostgreSQL database, `market_symbol` and `kline_candle`, through an existing SSH connection. The session was read-only with a 20-second query timeout. No database rows were modified. Connection details and credentials are not stored here.
- `clo-magma-daily.json` contains 249 completed daily candles per symbol, 2026-01-01 through 2026-09-06, including preceding observations for indicator warmup.
- Listings: `binance-perp-clousdt`, `binance-perp-magmausdt`; exchange `BINANCE`, market `USD_M_FUTURES`, interval `1d`.
- Display: CLOUSDT 2026-05-20 through 2026-09-02 (106 consecutive completed daily candles); MAGMAUSDT 2026-05-20 through 2026-09-02 (106 candles). Dates refer to UTC candle opening dates (09:00 KST).
- On 2026-09-09, the owner subsequently requested matching both endpoints to September 2. MAGMA now includes the completed August 31, September 1, and September 2 candles from the existing database export.
- On 2026-09-09, the owner also requested a slightly shorter lead-in for MAGMA. May 12–19 was excluded, preserving the lead-in to the June 3 rally, all subsequent candles, and the August 30 endpoint.
- On 2026-09-09, the owner requested removing CLO's initial decline or extending MAGMA if its preceding path resembled that decline. Review of the archived preceding MAGMA candles did not support that extension. CLO May 15–19 was excluded; its displayed low is now 0.05636 on May 28. The original May 19 low remains in the archived source data but is outside the displayed window. All subsequent candles and both end dates are preserved.
- Screenshot landmarks matched to database: CLO low 0.05503 on May 19 and high 0.30376 on June 23; MAGMA high 0.83581 on July 3 and low 0.15322 on August 17.
- The screenshot endpoint dates are inferred from the surrounding daily OHLC sequence. Screenshots show live candles: CLO 0.17418 during September 2, versus the completed close 0.18014; MAGMA 0.35329 during August 30, versus completed close 0.35165. The page deliberately renders completed database candles, not reconstructed intraday screenshots. This is a retrospective comparison, not an as-of forecast or a measured similarity score.
- Charts preserve actual OHLC and volume. Both charts display the same 106-day window with identical uniform daily spacing. Price and volume scales are independent. There is no nonuniform time warping, invented candle, or smoothing of prices.
- Desktop SVGs are 900×550. Mobile SVGs are 900×840 with larger labels and three date ticks for legibility; both render identical candles and volume values.
- No indicator overlays are displayed. Bollinger Bands, the 20-day moving average, their legends and the "Below: volume" label were removed at the owner's request on 2026-09-08. The volume bars themselves remain visible.
- The visible note "각 111개 확정 일봉 · 가격 눈금은 종목별로 표시" / "111 completed daily candles each · Separate price scales" was also removed on 2026-09-08 at the owner's request. Candle counts and independent scale details remain documented here.
- Run `node scripts/home/generate-recent-market-charts.mjs` to validate daily continuity, complete flags, OHLC constraints, counts and screenshot landmarks, then regenerate the SVGs. These are independent SVG drawings of stored market candles, not cropped third-party screenshots. Data provenance is retained here rather than added as a UI source link.
- `RecentCaseCarousel.tsx` owns the list of comparison pairs. Each entry contains both charts. A single pair is shown once without autoplay or inactive navigation dots; adding pairs enables the shared `StoryCaseCarousel` automatic rotation, directional wrap, keyboard navigation, mouse drag and touch swipe.

## 한국어 기록

운영 DB의 두 무기한 선물 일봉을 읽기 전용으로 조회했습니다. 로컬 DB는 8월 1일까지여서 사용하지 않았습니다. 이미지의 고점·저점 네 곳을 대조했고, 마지막 진행 중 캔들은 해당 날짜의 확정 일봉으로 표시합니다. 따라서 캡처 순간의 마지막 가격과 화면 차트의 종가는 다릅니다.

CLO는 5월 20일~9월 2일의 106개, MAGMA도 5월 20일~9월 2일의 106개 캔들을 사용합니다. 2026-09-09 사용자 요청으로 CLO의 초기 하락 구간인 5월 15~19일을 제외했습니다. MAGMA의 앞 구간은 유사한 초기 급락 흐름으로 보기 어려워 확장하지 않았으며, 후속 요청에 따라 5월 12~19일의 앞쪽 횡보 구간도 줄였습니다. 6월 3일 본격 상승 전 흐름은 남겼습니다. CLO의 표시 구간 저점은 5월 28일의 0.05636으로 갱신했으며, 기존 5월 19일 저점 0.05503은 원자료에 남아 있습니다. 이후 종료일을 맞춰 달라는 요청에 따라 MAGMA에 기존 DB 추출 자료의 8월 31일·9월 1일·9월 2일 확정 일봉을 추가했습니다.

날짜는 UTC 시작일이며 한국 시간으로는 매일 09:00입니다. 가격과 거래량 눈금은 종목별로 독립적입니다. 두 차트는 동일한 106일 구간을 같은 폭에 표시하므로 하루당 픽셀 간격도 같습니다. 캔들 원자료는 평활화하지 않았습니다. 볼린저밴드·이동평균선·범례와 '하단: 거래량' 문구는 2026-09-08 사용자 요청으로 제거했으며 거래량 막대는 유지합니다. 사례는 사용자가 지정한 육안 비교이며 유사도 점수나 사전 예측 성공을 주장하지 않습니다.

두 차트를 한 카드로 묶었습니다. 현재 한 사례에서는 자동 전환을 멈추며, 목록에 후속 사례를 추가하면 2번 섹션과 같은 양방향 무한 슬라이드가 작동합니다.
