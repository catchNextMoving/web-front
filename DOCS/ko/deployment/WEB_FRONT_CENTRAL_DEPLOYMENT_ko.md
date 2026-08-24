# web-front 중앙 자동배포

## 역할

`web-front` 저장소는 운영 정적 파일을 Docker 이미지에 담아 GHCR에 게시하고, digest로 고정한 이미지 주소를 중앙 `catchNextMoving/deployment` 저장소에 전달한다.

프론트는 백엔드식 Blue/Green 컨테이너 배포 대상이 아니다. 중앙 deployment 저장소가 이미지의 `/dist`를 버전별 release 디렉터리에 배치하고 검증한 뒤 `current` 링크를 원자적으로 전환한다. 외부 Nginx 정적 파일 서빙, 캐시 정책, 이전 release와 hash asset 보존 및 롤백도 중앙 deployment의 책임이다.

## 실행 순서

`.github/workflows/deploy-frontend.yml`은 `main` 브랜치 push에 실행된다.

1. 의존성 설치
2. lint, 테스트, typecheck, Vite build 검증
3. `linux/amd64` 정적 아티팩트 이미지 빌드
4. `ghcr.io/catchnextmoving/web-front:<commit SHA>` push
5. GHCR에서 게시된 태그의 실제 `sha256` digest 조회 및 검증
6. GitHub App installation token 생성
7. 중앙 `deploy-service.yml` Workflow 호출

앞 단계가 실패하면 이후 단계는 실행되지 않는다. 따라서 모든 검증과 이미지 push가 성공한 경우에만 중앙 배포가 요청된다.

## 이미지 계약

최종 이미지는 Nginx나 애플리케이션 서버를 실행하지 않는 정적 아티팩트 운반 이미지다. 중앙 deployment가 다음 경로를 추출한다.

```text
/dist
  index.html
  assets/...
```

이미지는 commit SHA 태그로 게시하지만 중앙에는 다음 digest 고정 주소를 전달한다.

```text
ghcr.io/catchnextmoving/web-front@sha256:<digest>
```

기존 `FRONTEND_PROD_ENV` secret이 있으면 BuildKit secret으로 빌드 단계에만 전달한다. 원본 환경 파일은 최종 이미지에 남지 않는다. Vite 환경값은 브라우저 번들에 포함되는 공개 설정만 사용해야 한다.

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
    "source_sha": "<github.sha>"
  }
}
```

인증에는 `actions/create-github-app-token@v2`로 만든 단기 installation token을 사용한다.

필수 GitHub 저장소 설정:

```text
Repository variable: CNT_DEPLOY_APP_ID
Repository secret:   CNT_DEPLOY_APP_PRIVATE_KEY
```

Workflow의 `GITHUB_TOKEN` 권한은 다음으로 제한한다.

```yaml
permissions:
  contents: read
  packages: write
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
