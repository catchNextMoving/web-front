# web-front Central Deployment

## Responsibility

The `web-front` repository packages production static files in a Docker image, publishes the image to GHCR, and sends a digest-pinned image reference to the central `catchNextMoving/deployment` repository.

The frontend is not deployed as a backend-style Blue/Green container service. The central deployment repository extracts `/dist` into a versioned release directory, validates it, and atomically switches the `current` link. The central repository also owns external Nginx static serving, cache policy, retention of previous releases and hashed assets, and rollback.

## Workflow sequence

`.github/workflows/deploy-frontend.yml` runs on pushes to `main`.

1. Install dependencies.
2. Run lint, tests, typecheck, and the Vite build.
3. Build a `linux/amd64` static artifact image.
4. Push `ghcr.io/catchnextmoving/web-front:<commit SHA>`.
5. Resolve and validate the published tag's actual `sha256` digest from GHCR.
6. Create a GitHub App installation token.
7. Dispatch the central `deploy-service.yml` workflow.

GitHub Actions does not run subsequent steps after a failed step, so the central deployment is requested only after all verification and image publishing steps succeed.

## Image contract

The final image is a static artifact carrier and does not run Nginx or an application server. The central deployment extracts this path:

```text
/dist
  index.html
  assets/...
```

The image is published with a commit SHA tag, but the central workflow receives a digest-pinned reference:

```text
ghcr.io/catchnextmoving/web-front@sha256:<digest>
```

When the existing `FRONTEND_PROD_ENV` secret is configured, it is exposed only to the build stage through a BuildKit secret. The source environment file is not retained in the final image. Vite variables must contain only public configuration because they are embedded in the browser bundle.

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
    "source_sha": "<github.sha>"
  }
}
```

Authentication uses a short-lived installation token created by `actions/create-github-app-token@v2`.

Required GitHub repository settings:

```text
Repository variable: CNT_DEPLOY_APP_ID
Repository secret:   CNT_DEPLOY_APP_PRIVATE_KEY
```

The workflow limits `GITHUB_TOKEN` to these permissions:

```yaml
permissions:
  contents: read
  packages: write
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
