# catchnexttrading web frontend

<details>
<summary>한국어</summary>

## 웹 프론트엔드

`catchnexttrading`은 사용자가 업로드한 차트 스크린샷과 유사한 과거 차트 흐름을 찾아주는 차트 유사도 검색 서비스입니다.

현재 1차 구현은 Binance 기반 암호화폐 캔들 데이터를 우선 대상으로 합니다. 다만 서비스는 장기적으로 암호화폐에만 한정되지 않고, 주식, ETF, 지수, 외환 등 여러 자산군의 차트 데이터까지 확장할 수 있도록 설계해야 합니다.

## 제품 방향

이 서비스의 목적은 단순 매매 알림이나 신호 제공이 아닙니다. 현재 차트와 비슷했던 과거 패턴을 찾고, 그 이후 어떤 움직임이 있었는지 참고할 수 있도록 돕는 것이 핵심입니다.

핵심 흐름:

1. 차트 스크린샷 업로드
2. 이미지에서 차트 구조와 가격 흐름 패턴 추출
3. 과거 시장 데이터에서 유사 구간 검색
4. 유사도, 매칭 기간, 이후 움직임 통계 표시
5. 선택한 매칭 구간 상세 비교

## 시장 데이터 범위

현재 우선순위:

- 암호화폐 캔들 데이터
- Binance 시장 데이터 연동

향후 확장 가능성:

- 미국 및 글로벌 주식
- ETF 및 지수
- 데이터 라이선스와 제공자 연동이 가능한 경우 국내 시장 데이터
- 여러 데이터 제공자를 감싼 provider-agnostic API

프론트엔드와 API 타입은 모든 결과가 Binance 암호화폐 심볼이라는 전제를 피해야 합니다. 재사용 가능한 타입과 UI에서는 다음처럼 일반화된 개념을 우선 사용합니다.

- `assetClass`
- `market`
- `symbol`
- `exchange`
- `timeframe`
- `dataProvider`

## 아키텍처

전체 서비스는 다음 구성으로 계획합니다.

- Spring Boot 백엔드: REST API, 인증, 비즈니스 로직, 데이터 저장, 시장 데이터 연동
- Python 분석 / AI 서버: 차트 이미지 분석, 패턴 추출, 유사도 계산, 정량 분석
- React + TypeScript + Vite 프론트엔드: 업로드, 검색 요청, 결과 시각화, 사용자 인터랙션

## 개발 명령어

Windows PowerShell에서 `npm` 실행 정책 문제가 있으면 `npm.cmd`를 사용합니다.

제품 단계는 `VITE_PRODUCT_MODE=beta` 또는 `stable`로 설정합니다. 설정하지 않으면 베타 안내를 표시합니다.

최초 로그인 후 본인인증 유도 모달은 기본적으로 표시하지 않습니다. 필요한 배포에서만 `VITE_PHONE_VERIFICATION_PROMPT_ENABLED=true`로 활성화합니다.

```powershell
npm.cmd run dev
npm.cmd run build
npm.cmd run lint
```

로컬 로그인은 `http://localhost:5173`으로 접속해야 합니다. `127.0.0.1:5173`은 백엔드의 허용 origin 및 세션 쿠키 호스트와 달라 로그인 요청이 실패할 수 있습니다. 개발 서버는 `localhost:5173`을 기본으로 사용하며, 잘못된 로컬 호스트·포트 조합은 시작 시 오류로 알려줍니다. 새 Git 워크트리에 `.env.local`이 없으면 기본 워크트리의 `.env.local`을 개발 서버가 읽습니다(파일을 복사하지 않습니다). 두 곳 모두 없으면 `VITE_API_BASE_URL`을 설정해야 합니다.

## 프론트엔드 가이드

- UI 컴포넌트 안에서 API를 직접 호출하지 않고 `src/modules/{domain}/api` 같은 API 레이어를 사용합니다.
- API 요청/응답 경계에는 타입을 명시합니다.
- 사용자에게 보이는 문구는 i18n 메시지 파일에서 관리하고, 한국어와 영어를 함께 갱신합니다.
- 비동기 화면은 loading, error, empty, success 상태를 처리합니다.
- 향후 여러 자산군을 지원할 수 있도록 UI와 타입을 일반화합니다.
- 재사용 컴포넌트에는 Binance 전용, crypto 전용 가정을 하드코딩하지 않습니다.

</details>

<details>
<summary>English</summary>

## Web Frontend

`catchnexttrading` is a chart similarity search service. Users upload a chart screenshot, and the system searches for historically similar chart flows.

Set the product stage with `VITE_PRODUCT_MODE=beta` or `stable`. When omitted, the beta experience is shown.

The post-login identity verification prompt is disabled by default. Enable it only for deployments that set `VITE_PHONE_VERIFICATION_PROMPT_ENABLED=true`.

The first implementation focuses on crypto candle data, especially Binance-based market data. However, the service should be designed as a multi-asset chart similarity platform so it can later support stocks, ETFs, indices, forex, and other market data sources.

## Product Direction

The service is not intended to be a simple trading signal or alert tool. Its goal is to help users find historical patterns similar to the current chart and review what happened after those patterns.

Core flow:

1. Upload a chart screenshot.
2. Extract the chart structure and price-flow pattern from the image.
3. Search historical market data for similar sections.
4. Show similarity scores, matching periods, and follow-up movement statistics.
5. Let users inspect selected matching sections in detail.

## Market Data Scope

Current priority:

- Crypto candle data
- Binance market data integration

Future expansion:

- US and global stocks
- ETFs and indices
- Domestic market data, if data licensing and provider integration allow it
- Multiple data vendors behind a provider-agnostic API

Frontend and API types should avoid assuming that every result is a Binance crypto symbol. Reusable types and UI should prefer generic concepts such as:

- `assetClass`
- `market`
- `symbol`
- `exchange`
- `timeframe`
- `dataProvider`

## Architecture

The overall service is planned around three parts:

- Spring Boot backend for REST APIs, authentication, business logic, persistence, and market data integration
- Python analysis / AI server for chart image analysis, pattern extraction, similarity calculation, and quantitative analysis
- React + TypeScript + Vite frontend for upload, search requests, result visualization, and user interaction

## Development Commands

Use `npm.cmd` on Windows PowerShell if `npm` is blocked by the execution policy.

```powershell
npm.cmd run dev
npm.cmd run build
npm.cmd run lint
```

Open local login at `http://localhost:5173`. `127.0.0.1:5173` uses a different origin and cookie host from the backend's allowed `localhost` origin, so sign-in can fail. The dev server defaults to `localhost:5173` and rejects an incompatible local host or port at startup. If a new Git worktree lacks `.env.local`, the dev server reads the primary worktree's file without copying it. Set `VITE_API_BASE_URL` if neither worktree has one.

## Frontend Guidelines

- Keep API calls in an API layer such as `src/modules/{domain}/api`, not directly inside UI components.
- Define request and response types at API boundaries.
- Keep user-facing strings in i18n message files and update Korean and English together.
- Handle loading, error, empty, and success states for async views.
- Keep UI concepts generic enough to support multiple asset classes later.
- Avoid hardcoding Binance-only or crypto-only assumptions in reusable components.

</details>
