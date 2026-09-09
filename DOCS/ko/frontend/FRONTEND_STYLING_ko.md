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
src/App.css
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
src/pages/home/HomePage.tsx
src/pages/home/HomePage.module.css
```

컴포넌트:

```text
src/components/AppHeader.tsx
src/components/AppHeader.module.css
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
src/components/Button.tsx
src/components/Button.module.css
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
