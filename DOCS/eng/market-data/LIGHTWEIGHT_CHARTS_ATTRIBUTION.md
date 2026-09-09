# Lightweight Charts attribution

The public `BusinessFooter` displays the TradingView creator name, copyright notice, and https://www.tradingview.com/ link. It also links to the complete license and NOTICE files under `/licenses/`, which Vite copies into the deployed site. Both Korean and English retain the upstream legal notice unchanged.

The main chart and workspace preview intentionally keep `attributionLogo: false`. The official LayoutOptions documentation permits disabling the logo when the website supplies the attribution link separately. Do not remove the footer attribution or hide the legal files without replacing this public attribution mechanism.

- Installed package checked: lightweight-charts 5.2.1 (declared range ^5.2.0).
- LICENSE copied without modification from the installed package.
- NOTICE copied from https://raw.githubusercontent.com/tradingview/lightweight-charts/v5.2.1/NOTICE . The 2025 copyright year follows that file; it is not the current year.
- Official guidance: https://tradingview.github.io/lightweight-charts/docs/api/interfaces/LayoutOptions#attributionlogo
- Recheck upstream LICENSE and NOTICE when upgrading the dependency. The library's source is not modified.

See the [Korean version](../../ko/market-data/LIGHTWEIGHT_CHARTS_ATTRIBUTION_ko.md).
