# DOCS

This directory organizes `catchnexttrading` web frontend documents by language and topic.

## Root Documents

- `AGENT.md`: overall project context, development principles, and frontend quality rules

## Packages

- `admin/`: Korean-only admin UI policy, user statistics/directory, journal entitlements, and batch operations

- `frontend/`: frontend structure, implementation status, feature flows, and styling rules
- `ga/`: GTM/GA4 integration, event policy, setup status, and verification steps
- `chart-search/`: chart search progress states, the complete SSE lifecycle, blue-green refactoring records, and the recommended main/search-server contract
- `market-data/`: market data API integration, backend contract, and chart indicator policy
- `payment/`: PG review and payment-related preparation documents
- `trading-journal/`: Binance USDⓈ-M journal UI, confirmed API adapter contract, and fixture verification
- `deployment/`: GHCR static artifact publishing and central deployment dispatch contract

The [admin batch guide](../ko/admin/binance-batch-dashboard_ko.md) covers daily/monthly execution and recovery operations in Korean; English flow and implementation summaries are in `frontend/`.

Some domain documents currently exist only in Korean. Add English counterparts under the same package structure when they are translated.
