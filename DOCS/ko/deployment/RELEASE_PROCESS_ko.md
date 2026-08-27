# web-front 릴리스 절차

## 기본 원칙

- `develop`은 기능과 수정사항을 통합하는 개발 브랜치다.
- `main`은 운영에 릴리스할 수 있는 검증된 코드만 보관한다.
- `develop`에서 `main`으로 보내는 릴리스 PR의 수동 머지를 최종 운영 배포 승인으로 간주한다.
- 릴리스 PR이 머지되면 Workflow가 merge commit에 annotated tag를 생성하고 운영 배포를 시작한다.
- `main`과 릴리스 태그에 직접 커밋하거나 force push하지 않는다.
- 첫 운영 버전은 `v0.1.0-beta.1`부터 시작한다.

```text
feature / fix branch
        |
        v
     develop
        |
        | release PR: release: vX.Y.Z[-beta.N]
        v
       main
        |
        | merge commit + annotated tag
        v
GHCR artifact image -> central static deployment
        |
        | production validation
        v
GitHub Release (separate explicit request)
```

## PR 자동 검증

PR 검증 Workflow는 역할별로 분리한다.

- `.github/workflows/verify-frontend.yml`의 `전체 자동 테스트`: `develop`과 `main` 대상 PR에서 실행
- `.github/workflows/release-metadata-validation.yml`의 `배포용 릴리즈 정보 검증`: `main` 대상 PR에서만 실행

검증 항목은 다음과 같다.

1. `npm ci`
2. lint
3. `npm run test:ci`로 현재 격리형 테스트 전체 실행
4. typecheck
5. Vite build
6. `main` 대상 PR에서는 `linux/amd64` 운영 아티팩트 이미지 빌드 검증(`push: false`)

현재 `test:ci`의 테스트는 실제 백엔드, PostgreSQL, Redis, 외부 API 또는 실제 브라우저를 사용하지 않는다. 향후 실제 실행 환경이 필요한 테스트는 현재 테스트와 섞지 않고 `test:integration` 또는 `test:e2e` 같은 별도 명령과 Workflow로 분리한다.

develop 대상 PR에는 `PR 자동 테스트 / 전체 자동 테스트` 하나만 표시한다. main 대상 릴리스 PR에는 다음 두 검증이 표시된다.

```text
PR 자동 테스트 / 전체 자동 테스트
PR 릴리즈 검증 / 배포용 릴리즈 정보 검증
```

main PR이 머지된 뒤 배포 Workflow는 해당 PR의 정확한 head commit에서 실행된 최신 완료 `verify-frontend.yml` 결과가 `success`인지 GitHub Actions API로 직접 확인한다. Workflow 실행 응답의 `pull_requests` 연결 배열은 머지 후 비어 있을 수 있으므로 성공 판정에 사용하지 않는다. 이미 통과한 lint, 테스트, typecheck, Vite build와 Docker build 검증은 머지 후 다시 실행하지 않는다.

PR 제목 수정은 코드나 테스트 결과를 바꾸지 않으므로 릴리스 정보 검증만 다시 실행한다.

저장소 요금제나 설정 때문에 branch protection으로 필수 상태를 강제할 수 없다면, 사용자가 `전체 자동 테스트`와 `배포용 릴리즈 정보 검증`의 성공을 직접 확인한 뒤에만 릴리스 PR을 머지한다. 테스트 Workflow가 실패했거나 성공 기록이 누락되면 머지 후 배포 Workflow도 태그 생성 전에 중단한다.

## 버전 정책

- `MAJOR`: 이전 버전과 호환되지 않는 변경
- `MINOR`: 이전 버전과 호환되는 기능 추가
- `PATCH`: 이전 버전과 호환되는 버그 수정
- 베타: 정식 버전 앞에 `-beta.N`을 붙인 사전 릴리스

현재 베타 단계의 첫 운영 릴리스는 `v0.1.0-beta.1`로 시작한다. 다음 베타는 `v0.1.0-beta.2`, `v0.1.0-beta.3`처럼 번호를 증가시키고 정식 출시 시 `v0.1.0`을 사용한다. 게시한 버전 태그를 이동, 삭제하거나 다른 commit에 재사용하지 않는다.

## main 릴리스 PR

사용자가 현재 대화에서 `develop`을 `main`으로 릴리스하는 PR을 명시적으로 요청해야 한다. 에이전트는 릴리스 PR을 준비하고 생성할 수 있지만 머지하지 않는다.

릴리스 PR 제목은 다음 둘 중 하나만 허용한다.

```text
release: vMAJOR.MINOR.PATCH
release: vMAJOR.MINOR.PATCH-beta.NUMBER
```

예시:

```text
release: v0.1.0-beta.1
release: v0.1.0
release: v0.1.1
```

버전은 릴리스 PR 제목을 단일 기준으로 사용한다. `package.json`의 개발용 버전을 릴리스마다 수정하지 않는다. Workflow가 제목에서 버전을 추출해 Docker 태그, OCI 메타데이터와 프론트 빌드의 `VITE_APP_VERSION`에 주입한다.

릴리스 태그는 기존 릴리스 태그보다 반드시 높아야 한다. 같은 버전을 다시 사용하거나 안정 버전 뒤에 같은 버전의 beta를 게시할 수 없다.

기능 PR은 필요에 따라 squash할 수 있지만 `develop -> main` 릴리스 PR은 반드시 GitHub의 **Create a merge commit** 방식으로 머지한다. squash 또는 rebase 머지는 운영 배포 전에 실패한다.

## main 머지와 자동 운영 배포

`.github/workflows/deploy-frontend.yml`은 main 대상 PR의 `closed` 이벤트를 수신하고 실제로 머지된 경우에만 실행한다.

1. PR의 정확한 head commit에서 실행된 최신 완료 `전체 자동 테스트` Workflow의 성공 기록을 확인한다.
2. PR 제목의 버전과 merge commit의 main 포함 여부 및 부모 관계를 검증한다.
3. merge commit에 annotated tag를 생성해 push한다.
4. `linux/amd64` 정적 아티팩트 이미지를 빌드한다.
5. 동일한 이미지에 릴리스 태그와 source SHA 태그를 게시하고 OCI 메타데이터를 기록한다.
6. 게시 결과의 정확한 digest를 사용해 중앙 deployment Workflow를 호출한다.

예를 들어 `release: v0.1.0-beta.1` 릴리스는 같은 이미지에 다음 태그를 게시한다.

```text
ghcr.io/catchnextmoving/web-front:v0.1.0-beta.1
ghcr.io/catchnextmoving/web-front:<main merge commit SHA>
```

중앙에는 태그가 아닌 다음 digest 고정 주소를 전달한다.

```text
ghcr.io/catchnextmoving/web-front@sha256:<digest>
```

중앙 배포의 정적 release 전환과 책임 경계는 [WEB_FRONT_CENTRAL_DEPLOYMENT_ko.md](./WEB_FRONT_CENTRAL_DEPLOYMENT_ko.md)를 따른다.

## 배포 확인과 GitHub Release

운영 확인 항목은 다음과 같다.

- 중앙 deployment Workflow 성공 여부
- 정적 파일 release 배치와 `current` 링크 전환 성공 여부
- 서비스 진입, 주요 정적 asset 및 API 연결 상태
- 브라우저 캐시 환경에서 기존 세션과 새 release asset 로딩 상태

사용자가 운영 동작을 확인한 뒤 GitHub Release 게시를 별도로 요청한다. main PR 머지와 자동배포만으로 GitHub Release까지 게시하지 않는다. `-beta.N` 버전은 GitHub의 Pre-release로 게시한다.

## 실패와 롤백

- 태그 생성 이후 Workflow가 실패하거나 운영 문제가 발생해도 이미 게시한 태그를 이동하거나 재사용하지 않는다.
- 중앙 deployment에서 직전 정상 release로 `current` 링크를 되돌려 롤백한다.
- 코드 수정이 필요하면 새 PATCH 또는 다음 beta 버전으로 다시 릴리스한다.
- 브라우저가 이전 HTML이나 hash asset을 참조할 수 있으므로 중앙 보존 정책에 따라 이전 release와 asset을 즉시 삭제하지 않는다.

## Hotfix

- 긴급 수정은 `main`에서 `hotfix/*` 브랜치를 만들고 PR을 통해 `main`에 반영한 뒤 새로운 PATCH 버전으로 배포한다.
- hotfix PR도 릴리스 제목, 전체 main PR 검증과 merge commit 규칙을 동일하게 적용한다.
- `main`의 hotfix는 `develop`에도 다시 반영한다.
