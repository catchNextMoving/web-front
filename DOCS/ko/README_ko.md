# DOCS

이 디렉터리는 `catchnexttrading` 웹 프론트엔드 문서를 언어별, 주제별로 정리한다.

## 루트 문서

- `AGENT_ko.md`: 전체 프로젝트 맥락, 개발 원칙, 프론트엔드 품질 기준

## 패키지

- `admin/`: 한국어 전용 관리자 화면 정책, 사용자 통계·검색·매매일지 권한, Binance 배치 조회와 일일·월별 복구 운영 계약

- `frontend/`: 프론트엔드 구조, 구현 현황, 화면/기능 흐름, 스타일링 기준
- `ga/`: GTM/GA4 연동, 이벤트 정책, 설정 상태, 검증 방법
- `chart-search/`: 차트 검색 진행 상태, SSE 전체 생명주기, 블루그린 대응 리팩토링 기록, 메인 서버와 검색/분석 서버 간 권장 계약
- `market-data/`: 시장 데이터 API 연동, 백엔드 계약, 차트 보조지표 정책, TODO
- `payment/`: PG 심사, PortOne 본인인증/결제 구현 TODO
- `trading-journal/`: Binance USDⓈ-M 매매일지 UI, 확정 API adapter 계약, fixture 검증
- `deployment/`: GHCR 정적 아티팩트 게시와 중앙 자동배포 호출 계약
