# FRONTEND_STYLING

이 문서는 `web-frontend`의 CSS 작성 규칙과 스타일 파일 배치 기준을 정리한다.

## 기본 원칙

- 페이지와 컴포넌트 스타일은 CSS Modules를 사용한다.
- 전역 CSS는 최소화한다.
- 새 UI를 만들 때 `App.css`에 기능 스타일을 추가하지 않는다.
- 스타일 파일은 소유 컴포넌트 또는 페이지 옆에 둔다.

## 현재 스타일 파일 역할

```text
src/index.css
```

- CSS reset
- `:root` 색상/타이포 변수
- `body`, `button`, `input`, `textarea` 같은 기본 요소 스타일

```text
src/app/App.css
```

- 최소 전역 유틸리티
- 현재는 `.eyebrow`와 focus-visible 스타일만 유지

```text
*.module.css
```

- 페이지/컴포넌트 소유 스타일
- 클래스명 충돌 방지
- 해당 UI가 삭제되면 함께 삭제 가능한 스타일

## 파일 배치 규칙

페이지:

```text
src/modules/home/pages/HomePage.tsx
src/modules/home/pages/HomePage.module.css
```

컴포넌트:

```text
src/modules/shell/components/AppHeader.tsx
src/modules/shell/components/AppHeader.module.css
```

규칙:

- `Foo.tsx`의 주요 스타일은 `Foo.module.css`에 둔다.
- 다른 컴포넌트의 내부 DOM 구조를 CSS로 직접 겨냥하지 않는다.
- 반복되는 UI가 많아지면 공통 컴포넌트로 뽑고 그 컴포넌트가 스타일을 소유한다.

## CSS Modules 사용 방식

```tsx
import styles from './AccountPage.module.css'

export function AccountPage() {
  return <section className={styles.page}>...</section>
}
```

조건부 클래스:

```tsx
<span className={isActive ? `${styles.status} ${styles.active}` : styles.status}>
  상태
</span>
```

전역 유틸리티를 모듈 안에서 참조해야 할 때:

```css
.hero p:not(:global(.eyebrow)) {
  margin: 0;
}
```

## 전역 CSS 허용 기준

전역 CSS에 둘 수 있는 것:

- reset
- CSS 변수
- HTML 기본 요소 스타일
- focus-visible 같은 접근성 공통 스타일
- 여러 컴포넌트가 의도적으로 공유하는 아주 작은 유틸리티

전역 CSS에 두지 않는 것:

- 페이지 레이아웃
- 버튼 변형
- 카드/패널
- 특정 화면의 grid/flex 구성
- 특정 컴포넌트 내부 스타일

## 클래스명 규칙

CSS Modules에서는 파일 단위로 scope가 분리되므로 과도한 prefix는 필요 없다.

권장:

```css
.page
.shell
.content
.panel
.primaryButton
.emptyState
```

피해야 할 것:

```css
.new-blue-big-button
.tempBox
.style1
.commonPanelButOnlyForAccount
```

## 버튼과 공통 UI

현재는 각 페이지/컴포넌트가 필요한 버튼 스타일을 소유한다.

반복이 많아지면 다음처럼 공통 컴포넌트로 이동한다.

```text
src/shared/ui/Button.tsx
src/shared/ui/Button.module.css
```

공통화 기준:

- 같은 스타일과 같은 의미가 3곳 이상 반복된다.
- disabled/loading/icon 같은 상태가 여러 화면에서 필요하다.
- 디자인 변경 시 여러 파일을 동시에 수정해야 한다.

## 반응형 규칙

- 모듈 파일 안에 해당 컴포넌트의 media query를 함께 둔다.
- 텍스트가 버튼이나 카드 밖으로 넘치지 않게 한다.
- 고정 크기 UI는 `min/max`, `aspect-ratio`, grid track 등으로 레이아웃 흔들림을 막는다.
- viewport width에 직접 비례하는 font-size는 피한다.
- 홈 히어로의 제목과 설명문은 노트북/모바일 구간에서 함께 축소해 시각적 비례를 맞춘다.
- 한글 문구는 단어가 부자연스럽게 쪼개지지 않도록 필요한 경우 `word-break: keep-all`을 컴포넌트 모듈 안에 둔다.
- 680px 이하의 공통 헤더는 브랜드·메뉴 버튼과 주요 내비게이션의 2단 구성이다. 주요 메뉴는 계속 노출하고, 넘칠 때만 가로 스크롤한다.
- 모바일의 로그인·언어 선택은 오른쪽 메뉴에 배치한다. 로그인 후에는 계정·로그아웃과 권한에 따른 관리자 링크를 메뉴에서 바로 제공한다. 메뉴는 화면 위에 겹쳐 열려 차트 높이를 바꾸지 않는다.
- 메뉴는 Escape, 외부 클릭, 포커스 이탈, 메뉴 항목 실행, 데스크톱 전환으로 닫는다. 열 때 첫 컨트롤로 포커스를 옮기고 Escape로 닫을 때 트리거로 복원한다.
- 브랜드 소개 문구는 로고 옆 가용 폭에 맞춘 컨테이너 단위 글자 크기로 한 줄을 유지한다. 680px 초과에서는 기존 헤더 배치와 인증 컨트롤을 유지한다.

### 작업실 반응형 배치

- 작업실은 기존 단일 열 전환 기준인 980px 이하에서 브랜드·분석 세션 아이콘·새 분석 버튼을 한 줄에 배치하고, 별도 제목 행을 생략해 메시지 영역을 확보한다. 현재 세션은 목록의 선택 표시로 확인한다. 980px 초과에서는 기존 왼쪽 사이드바와 제목 행을 유지한다.
- `WorkspaceSessionSidebar`가 반응형 세션 목록의 표시와 닫기·포커스 복원을 담당한다. 모바일 목록은 모달 패널로 열리며, 기존 세션 선택·새 분석·이름 변경·삭제 콜백을 공유한다. 이름 변경 중 Escape는 이름 변경 창만 닫는다.
- `useCompactWorkspace`의 화면 폭 조건과 `Workspace.module.css`의 980px 조건은 함께 유지한다. 화면 높이는 `100dvh`로 확보하고 메시지 영역만 남은 공간 안에서 스크롤한다.
- 좁은 화면의 검색 환경설정은 입력창 안의 원형 톱니 버튼으로 제공하며, 설정은 입력창 너비의 높이가 제한된 패널로 위쪽에 펼친다. 외부 누르기 또는 Escape로 닫을 수 있다. 아이콘 버튼에는 접근 가능한 이름을 제공한다. 검색 옵션 안내는 접어 제공하며, 검색 조건과 지원 범위 정책은 변경하지 않는다.
- 좁은 화면에서 새 분석의 빈 메시지 영역은 안내의 시작 부분을 보여준다. 이력이 있는 세션으로 돌아오면 저장한 위치와 펼침 상태를 복원하며, 최초 방문 또는 명시적 검색 전송 시 최신 이력으로 이동한다. 메시지 영역은 `overflow-anchor: none`으로 브라우저 보정과 타임라인의 위치 복원이 중복되지 않게 한다.
- 좁은 화면의 세션 패널 너비는 화면의 80%이며 검색 설정 톱니 버튼은 29px이다. 상위 최대 4개 결과 차트는 다음 카드 일부가 보이는 가로 스크롤 목록으로 제공하고, 나머지 결과는 기존 접이식 목록을 유지한다.
- 좁은 화면의 사용자 메시지는 요청 표시를 위에 두고, 그 아래 왼쪽에 첨부 사진, 오른쪽에 파일명·요청 내용·날짜를 배치한다. 사진 미리보기는 117×98px이며 누르면 기존 확대 보기로 확인할 수 있다. 긴 파일명은 줄바꿈하고, 사진 없는 요청은 전체 너비를 사용한다. 데스크톱의 사진 크기와 결과 그리드는 유지한다.
- 680px 이하의 입력 패턴 카드는 그래프 높이를 110px로 줄이고 심볼·봉 단위, 자산군·상품 유형을 각각 좌우로 배치한다. 신뢰도는 마지막 전체 너비 행에 표시하며, 상단 배지에 점 개수가 표시될 때만 하단 중복 항목을 숨긴다. 긴 값은 줄바꿈하여 유지한다.

## 색상과 팔레트

현재 전역 색상 변수는 `src/index.css`에 있다.

새로운 색상이 필요할 때:

- 먼저 기존 변수로 표현 가능한지 확인한다.
- 특정 화면에서만 필요한 색상은 모듈 안에 둔다.
- 여러 화면에서 반복되면 `:root` 변수로 승격한다.

## 리팩터링 체크리스트

- `App.css`에 새 화면 스타일을 추가하지 않았는가?
- 컴포넌트 옆에 `*.module.css`를 만들었는가?
- 전역 클래스명에 의존하는 부분은 의도적인가?
- 빌드와 린트가 통과하는가?
- 작은 변경으로 다른 화면 스타일이 바뀌지 않는가?

## 홈 랜딩 스타일

히어로와 랜딩 사이에는 노란색 영역과 위·아래 검은 수직 그라데이션 그림자를 두어 안쪽으로 들어간 경계를 표현합니다. 그림자는 가로 양끝까지 유지됩니다. 랜딩 스타일은 `HomeLandingStory.module.css`에서 관리합니다. 최근 비교 차트는 데스크톱에서 두 열, 760px 이하에서 한 열이며 모바일 전용 SVG의 큰 눈금을 사용합니다. 3번 본문 폭은 최대 900px이고 작은 화면에서는 자연스럽게 줄바꿈합니다.

두 공개 랜딩의 상단 전환 버튼은 `ProductLandingSwitch.module.css`에서 관리합니다. 기본 매매일지 랜딩의 히어로와 기능 구획은 `TradingJournalLandingPage.module.css`, 자금 흐름·날짜별 거래 예시 그래픽은 `JournalLandingIllustrations.module.css`에서 관리합니다. 예시 그래픽은 750px 이하에서 한 열로 배열합니다. 자금 차트의 초록 `+`와 빨강 `−` 원은 선물 지갑 유입·유출을 구분하고, 달력의 초록·빨강 칸은 수익·손실, 칸 안 숫자는 거래 횟수를 뜻합니다.
