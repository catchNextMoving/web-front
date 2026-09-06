# web-front 중앙 자동배포

## 역할

`web-front` 저장소는 운영 정적 파일을 Docker 이미지에 담아 GHCR에 게시하고, digest로 고정한 이미지 주소를 중앙 `catchNextMoving/deployment` 저장소에 전달한다.

프론트는 백엔드식 Blue/Green 컨테이너 배포 대상이 아니다. 중앙 deployment 저장소가 이미지의 `/dist`를 버전별 release 디렉터리에 배치하고 검증한 뒤 `current` 링크를 원자적으로 전환한다. 외부 Nginx 정적 파일 서빙, 캐시 정책, 이전 release와 hash asset 보존 및 롤백도 중앙 deployment의 책임이다.

## 실행 순서

`.github/workflows/deploy-frontend.yml`은 main 대상 릴리스 PR이 수동으로 머지될 때 실행된다. 릴리스 PR 제목과 태그 규칙은 [RELEASE_PROCESS_ko.md](./RELEASE_PROCESS_ko.md)를 따른다.

1. 릴리스 PR의 main 대상 자동 검증 성공 상태를 확인한다.
2. 릴리스 버전, main merge commit과 부모 관계를 검증한다.
3. merge commit에 annotated release tag를 생성한다.
4. `linux/amd64` 정적 아티팩트 이미지 빌드
5. 릴리스 버전 태그와 source SHA 태그로 동일한 이미지를 GHCR에 push
6. build/push 결과의 실제 `sha256` digest 확보
7. GitHub App installation token 생성
8. 중앙 `deploy-service.yml` Workflow 호출

전체 lint, 격리형 테스트, typecheck, Vite build와 Docker build 검증은 develop/main 대상 PR에서 먼저 수행하며 main 머지 후 반복하지 않는다. 앞 단계가 실패하면 이후 단계는 실행되지 않으므로 PR 검증, 릴리스 검증과 이미지 push가 모두 성공한 경우에만 중앙 배포가 요청된다.

## 이미지 계약

최종 이미지는 Nginx나 애플리케이션 서버를 실행하지 않는 정적 아티팩트 운반 이미지다. 중앙 deployment가 다음 경로를 추출한다.

```text
/dist
  index.html
  assets/...
```

이미지는 릴리스 태그와 main merge commit SHA 태그로 게시한다.

```text
ghcr.io/catchnextmoving/web-front:v0.1.0-beta.1
ghcr.io/catchnextmoving/web-front:<main merge commit SHA>
```

`org.opencontainers.image.version`, `revision`, `source`, `title` OCI 라벨을 함께 기록한다. 릴리스 버전은 Docker build argument로 전달되어 Vite의 `VITE_APP_VERSION`에도 주입된다.

중앙에는 변경 가능한 태그가 아니라 다음 digest 고정 주소를 전달한다.

```text
ghcr.io/catchnextmoving/web-front@sha256:<digest>
```

기존 `FRONTEND_PROD_ENV` secret이 있으면 BuildKit secret으로 빌드 단계에만 전달한다. 원본 환경 파일은 최종 이미지에 남지 않는다. API 주소와 GTM 등 기존 설정을 보존하기 위해 Grafana 주소만 추가하려고 이 secret 전체를 덮어쓰지 않는다.

관리자 사용자 메뉴의 운영 Grafana 링크는 GitHub Repository Variable `VITE_GRAFANA_URL`로 관리한다. 릴리스 Workflow가 이 공개 값을 같은 이름의 Docker build argument로 전달하고, Dockerfile이 Vite 빌드 환경에 주입한다. 운영 값은 `http://172.30.1.200:13000`이며, 값이 없거나 HTTP(S) URL이 아니면 운영 빌드에서 링크를 표시하지 않는다.

## 중앙 호출 계약

호출 대상:

```text
POST /repos/catchNextMoving/deployment/actions/workflows/deploy-service.yml/dispatches
```

payload:

```json
{
  "ref": "main",
  "inputs": {
    "service": "web-front",
    "image": "ghcr.io/catchnextmoving/web-front@sha256:<실제 digest>",
    "source_repository": "catchNextMoving/web-front",
    "source_sha": "<main merge commit SHA>"
  }
}
```

인증에는 `actions/create-github-app-token@v3`로 만든 단기 installation token을 사용한다. 토큰은 `catchNextMoving/deployment`의 Actions 쓰기 권한으로 제한한다.

필수 GitHub 저장소 설정:

```text
Repository variable: CNT_DEPLOY_APP_CLIENT_ID
Repository variable: VITE_GRAFANA_URL
Repository secret:   CNT_DEPLOY_APP_PRIVATE_KEY
```

Workflow의 기본 `GITHUB_TOKEN` 권한은 `contents: read`다. 각 job은 필요한 최소 권한만 추가한다.

```yaml
release:
  contents: write
  actions: read
publish:
  contents: read
  packages: write
dispatch:
  contents: read
```

## 책임 경계

이 저장소에서는 다음 항목을 구현하지 않는다.

- 서버 SSH 또는 self-hosted runner
- Docker Compose
- 외부 Nginx 설정과 reload
- PostgreSQL
- 컨테이너 Blue/Green 전환
- release 디렉터리 관리, `current` 링크 전환 및 롤백
- 이전 release와 hash asset 보존 정책
