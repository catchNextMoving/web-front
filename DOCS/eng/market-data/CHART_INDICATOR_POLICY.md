# Chart Indicator Policy

## Purpose and scope

This document defines the data source, calculation rules, defaults, placement, and persistence policy for indicators on `/charts`.

- The backend provides OHLCV candles only.
- The frontend calculates indicators from OHLCV.
- Indicators requiring individual trades or order-book data are excluded.
- Indicators from the same family may be selected together. The UI only warns about redundant signal interpretation.

## Candle loading and warmup

- Data arriving during a mouse drag or touch gesture waits until the gesture and momentum have settled for 120ms. Only the latest pending update is applied, preserving the viewport at that time. Pending updates suppress additional loading based on the older rendered data.

- When the complete stored history is shorter than the display/warmup request, as with monthly/yearly candles, only available candles are used. Candles are neither synthesized nor replaced with another timeframe to fill indicator periods. Exact-range warmup loads the latest candles with an end time one second before the range starts and is skipped when its count is zero.
- The initial display size is 180 candles. Lazy loading calculates the actual shortage from the visible logical range plus a buffer of 25% of the visible width or at least 40 candles, then makes one directional request for at least 180 and at most 1,000 candles. Applying data does not trigger an automatic same-direction recheck or chained refill.
- The client retains at least 200 earlier candles for indicator warmup. The required warmup expands from the active indicators and their current periods, including nested periods such as StochRSI and MACD signal smoothing.
- The displayed candle window retains at most 5,000 candles for the current symbol and timeframe. Loading toward one edge evicts candles from the opposite edge.
- Evicted candles are retained in an in-memory cache of at most 5,000 candles scoped to the current symbol and timeframe. A reverse pan restores a complete requested batch from this cache without an API call; changing the symbol/timeframe or leaving the page discards the cache.
- Indicator calculation data is bounded to the retained display window plus its setting-derived earlier warmup.
- A failed pagination request keeps the existing chart visible and shows a non-blocking error with a retry action.
- Inactive indicators and disabled plots are not calculated.

## Defaults and persistence

- Default active indicators: `VOL`, `MA`
- Quick toggles: `MA`, `BOLL`, `RSI`, `VOL`
- Other indicators are managed through the Indicators panel.
- Indicators are not mutually exclusive.
- Preferences are stored in localStorage under `catch-next-trading:market-chart-preferences:v5`.
- Per-account server persistence is not currently supported.

## Supported indicator contract

| Category | Indicator | Default calculation/plots | Placement |
| --- | --- | --- | --- |
| Trend | MA | 7, 20, and 100 enabled; up to five lines | Price chart |
| Trend | EMA | 7, 25, and 99 enabled; up to five lines | Price chart |
| Trend | MACD | 12, 26, 9 / DIF, DEA, positive and negative histogram | Separate pane |
| Trend | DMI | 14 / +DI, -DI, ADX | Separate pane |
| Trend | SAR | step 0.02, maximum 0.2 | Price chart |
| Trend | Supertrend | 10, 3 / up and down trend | Price chart |
| Momentum | RSI | 6, 12, 24 / guides 70 and 30 | Separate pane |
| Momentum | KDJ | 9, 3, 3 / K, D, J | Separate pane |
| Momentum | StochRSI | 14, 14, 3, 3 / K, D | Separate pane |
| Momentum | WR | 14 | Separate pane |
| Momentum | CCI | 20 | Separate pane |
| Momentum | MTM | 10, 10 / MTM and MTM average | Separate pane |
| Volatility | BOLL | 20, 2 / upper, basis, lower | Price chart |
| Volatility | ATR | 14 | Separate pane |
| Volume and average price | VOL | Up/down volume histogram without an average line | Separate pane |
| Volume and average price | VWAP | Daily cumulative VWAP reset at UTC 00:00 | Price chart |
| Volume and average price | OBV | OBV, MA 7, EMA 7 | Separate pane |
| Volume and average price | MFI | 7, 14, 21 | Separate pane |
| Volume and average price | EMV | 14, 9 / EMV and EMV average | Separate pane |

## VWAP policy

VWAP is not a rolling fixed-candle average. For each UTC day, it cumulatively weights the typical price `(high + low + close) / 3` by candle volume and resets at UTC 00:00.

- If the first UTC day is missing its opening candle, that incomplete day is not rendered.
- A complete daily VWAP is rendered from the next UTC 00:00 boundary.

## Presentation policy

- Current-value labels and price lines are disabled for candles and all indicator series.
- The price scale follows the precision of loaded OHLC prices up to eight decimal places.
- Volume uses a pane and right scale separate from price and includes the base-asset unit.
- On desktop and mobile, price and volume scales overlay the plot with tick labels aligned to the right edge. The scale border is hidden while the axis drag target remains available.
- Volume bars reach the pane's zero baseline without a bottom scale margin.
- Each selected pane indicator receives an independent lower pane.

## Mobile chart UX

- The header, collapsed notice/market controls, chart toolbar, and plot use the stable browser viewport height (`svh`) for layout. The price chart and lower indicator panes share the remaining space without increasing total height when indicators are added. The plot has a 240px minimum; expanded controls or shorter viewports allow page scrolling. Desktop keeps its indicator-count-based chart height policy.
- The data availability notice starts collapsed above the symbol/market selector and toggles through its heading. Desktop keeps the full notice in its existing position.
- At widths of 680px or less, symbol/market filters start collapsed and the summary shows only the latest close. Range high, range low, and total range volume are hidden.
- Quick timeframe options are the supported subset of `15m`, `1h`, `4h`, and `1d`. More exposes every timeframe supported by the listing, preserving the distinction between `m` and `M`.
- Quick indicators scroll horizontally while the Indicators button stays on the right. Indicator selection and settings use bottom panels that lock background page scrolling while open.
- At widths of 680px or less, or with a coarse primary pointer, vertical dragging in the plot scrolls the page. Dragging the right price axis vertically adjusts the price scale. Horizontal chart movement and pinch zoom remain enabled; time-axis dragging and pane resizing are disabled.
- Viewport/input changes update gesture options without rebuilding the chart. Desktop layout and existing mouse behavior are preserved.
- Verify vertical scroll, diagonal movement, pinch, long press, and scrolling inside indicator panels on physical phones. Desktop viewport checks do not replace real touch verification.

## Verification requirements

- Calculation functions reject invalid periods and ranges.
- Stored legacy preferences migrate safely to the current schema.
- Reference tests cover daily UTC VWAP, MTM and EMV average lines, and low-priced asset precision.
- Maximum-period regression tests verify that the dynamic warmup produces initialized values in the displayed range.
- Registry tests verify that every indicator has a complete, typed series-definition and default-appearance contract.
- Renderer tests cover chart lifecycle cleanup, creation of active and visible series only, pane assignment, locale updates, and viewport preservation across data replacement and bidirectional movement.
- UI tests cover pagination failure, retry, shortage-based request caps, bidirectional eviction/cache restoration, cache disposal on symbol change, and the calculation-data bound.
