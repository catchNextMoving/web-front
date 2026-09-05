# web-front Central Deployment

## Responsibility

The `web-front` repository packages production static files in a Docker image, publishes the image to GHCR, and sends a digest-pinned image reference to the central `catchNextMoving/deployment` repository.

The frontend is not deployed as a backend-style Blue/Green container service. The central deployment repository extracts `/dist` into a versioned release directory, validates it, and atomically switches the `current` link. The central repository also owns external Nginx static serving, cache policy, retention of previous releases and hashed assets, and rollback.

## Workflow sequence

`.github/workflows/deploy-frontend.yml` runs when a release PR targeting main is manually merged. See [RELEASE_PROCESS.md](./RELEASE_PROCESS.md) for the release PR title and tag rules.

1. Require the successful automatic verification status from the release PR targeting main.
2. Validate the release version, main merge commit, and parent relationship.
3. Create an annotated release tag on the merge commit.
4. Build a `linux/amd64` static artifact image.
5. Push the same image to GHCR with release-version and source-SHA tags.
6. Capture the build/push result's actual `sha256` digest.
7. Create a GitHub App installation token.
8. Dispatch the central `deploy-service.yml` workflow.

Complete lint, isolated tests, typecheck, the Vite build, and Docker build validation run on PRs targeting develop or main and are not repeated after a main merge. GitHub Actions does not run subsequent jobs after a failed dependency, so central deployment is requested only after PR verification, release validation, and image publishing succeed.

## Image contract

The final image is a static artifact carrier and does not run Nginx or an application server. The central deployment extracts this path:

```text
/dist
  index.html
  assets/...
```

The image is published with release and main merge commit SHA tags:

```text
ghcr.io/catchnextmoving/web-front:v0.1.0-beta.1
ghcr.io/catchnextmoving/web-front:<main merge commit SHA>
```

The workflow also records the `org.opencontainers.image.version`, `revision`, `source`, and `title` OCI labels. The release version is passed as a Docker build argument and exposed to the Vite build as `VITE_APP_VERSION`.

The central workflow receives a digest-pinned reference instead of either mutable tag:

```text
ghcr.io/catchnextmoving/web-front@sha256:<digest>
```

When the existing `FRONTEND_PROD_ENV` secret is configured, it is exposed only to the build stage through a BuildKit secret. The source environment file is not retained in the final image. Do not overwrite the complete secret merely to add the Grafana URL, because the existing API and GTM settings must be preserved.

The production Grafana link in the admin user menu is managed as the GitHub Repository Variable `VITE_GRAFANA_URL`. The release workflow passes this public value through a Docker build argument with the same name, and the Dockerfile exposes it to the Vite build environment. The production value is `http://172.30.1.200:13000`. The production build hides the link when the value is missing or is not an HTTP(S) URL.

## Central dispatch contract

Endpoint:

```text
POST /repos/catchNextMoving/deployment/actions/workflows/deploy-service.yml/dispatches
```

Payload:

```json
{
  "ref": "main",
  "inputs": {
    "service": "web-front",
    "image": "ghcr.io/catchnextmoving/web-front@sha256:<actual digest>",
    "source_repository": "catchNextMoving/web-front",
    "source_sha": "<main merge commit SHA>"
  }
}
```

Authentication uses a short-lived installation token created by `actions/create-github-app-token@v3`. The token is restricted to Actions write access on `catchNextMoving/deployment`.

Required GitHub repository settings:

```text
Repository variable: CNT_DEPLOY_APP_CLIENT_ID
Repository variable: VITE_GRAFANA_URL
Repository secret:   CNT_DEPLOY_APP_PRIVATE_KEY
```

The workflow defaults `GITHUB_TOKEN` to `contents: read` and grants only the additional permissions required by each job:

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

## Out of scope

This repository does not implement:

- Server SSH or a self-hosted runner
- Docker Compose
- External Nginx configuration or reloads
- PostgreSQL
- Container Blue/Green switching
- Release directory management, `current` link switching, or rollback
- Retention policy for previous releases and hashed assets
