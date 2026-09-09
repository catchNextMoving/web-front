# Lightweight Charts 제작자 고지

공개 공통 푸터에 TradingView 제작자·저작권 고지와 홈페이지 링크를 표시하고 라이선스 전문·NOTICE 원문을 연결합니다. 한국어·영어 모두 원문의 저작권 고지를 보존합니다.

공식 문서는 별도 TradingView 링크가 제공되면 차트 내부 로고를 비활성화할 수 있다고 명시합니다. 상세·미리보기 차트는 이 방식을 사용하므로 attributionLogo: false를 유지합니다. 대체 수단 없이 푸터 고지나 공개 파일을 삭제하지 않습니다.

- 확인한 설치 버전: lightweight-charts 5.2.1, 선언 범위 ^5.2.0.
- LICENSE: 설치 패키지의 전문을 수정 없이 public/licenses/lightweight-charts-LICENSE.txt로 복사했습니다.
- NOTICE: v5.2.1 원문을 public/licenses/lightweight-charts-NOTICE.txt에 보관했습니다. 2025년 표기는 현재 연도가 아닌 원문 저작권 연도입니다.
- 배포: Vite가 public/licenses를 dist/licenses로 복사하고 Docker 빌드는 dist 전체를 배포 산출물에 포함합니다. 로그인 없이 접근 가능한 경로를 유지합니다.
- 라이브러리 원본 코드는 수정하지 않았으며, 의존성 업데이트 시 LICENSE·NOTICE와 고지 조건을 다시 확인합니다.

공식 근거:

- https://tradingview.github.io/lightweight-charts/docs/api/interfaces/LayoutOptions#attributionlogo
- https://tradingview.github.io/lightweight-charts/docs#license-and-attribution
- https://raw.githubusercontent.com/tradingview/lightweight-charts/v5.2.1/NOTICE

[English version](../../eng/market-data/LIGHTWEIGHT_CHARTS_ATTRIBUTION.md)
