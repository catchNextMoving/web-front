# web-front Release Process

## Core policy

- `develop` integrates features and fixes.
- `main` contains only code approved for production release.
- Manually merging a release PR from `develop` to `main` is the final production deployment approval.
- After the release PR is merged, the workflow creates an annotated tag on the merge commit and starts production deployment.
- Do not commit or force-push directly to `main` or release tags.
- Production versions start at `v0.1.0-beta.1`.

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

## Automatic PR verification

PR verification workflows are separated by responsibility:

- `전체 자동 테스트` in `.github/workflows/verify-frontend.yml`: PRs targeting `develop` or `main`
- `배포용 릴리즈 정보 검증` in `.github/workflows/release-metadata-validation.yml`: only PRs targeting `main`

The workflow performs:

1. `npm ci`
2. Lint
3. Every current isolated test through `npm run test:ci`
4. Typecheck
5. Vite build
6. A non-publishing `linux/amd64` production artifact image build for PRs targeting `main`

The current `test:ci` suite does not use a real backend, PostgreSQL, Redis, external APIs, or a real browser. Future tests that require a running environment must be separated into commands and workflows such as `test:integration` or `test:e2e` instead of being mixed into this suite.

Develop PRs display only `PR 자동 테스트 / 전체 자동 테스트`. Release PRs targeting main display these two checks:

```text
PR 자동 테스트 / 전체 자동 테스트
PR 릴리즈 검증 / 배포용 릴리즈 정보 검증
```

After a main PR is merged, the deployment workflow queries the GitHub Actions API for the latest completed `verify-frontend.yml` run on the exact PR head commit and requires its conclusion to be `success`. It does not use the workflow run response's `pull_requests` association array because GitHub may return that array empty after merge. It does not repeat lint, tests, typecheck, the Vite build, or the validated Docker build after merge.

Editing a PR title reruns only release metadata validation because it does not change code or test results.

If the repository plan or settings cannot enforce required checks through branch protection, the user must manually confirm successful `전체 자동 테스트` and `배포용 릴리즈 정보 검증` checks before merging. A failed or missing test workflow run also stops the post-merge deployment workflow before it creates a tag.

## Version policy

- `MAJOR`: backward-incompatible change
- `MINOR`: backward-compatible feature
- `PATCH`: backward-compatible fix
- Beta: prerelease version with a `-beta.N` suffix

The beta phase starts at `v0.1.0-beta.1`. Subsequent betas increment to `v0.1.0-beta.2`, `v0.1.0-beta.3`, and so on, followed by `v0.1.0` for the stable release. Never move, delete, or reuse a published release tag on another commit.

## Main release PR

The user must explicitly request a release PR from `develop` to `main` in the current conversation. An agent may prepare and create the PR but must never merge it.

The PR title must use exactly one of these forms:

```text
release: vMAJOR.MINOR.PATCH
release: vMAJOR.MINOR.PATCH-beta.NUMBER
```

Examples:

```text
release: v0.1.0-beta.1
release: v0.1.0
release: v0.1.1
```

The release PR title is the single source of truth for the version. `package.json` keeps its development version. The workflow extracts the version and injects it into Docker tags, OCI metadata, and the frontend build as `VITE_APP_VERSION`.

The release tag must be newer than every existing release tag. A version cannot be reused, and a beta for the same version cannot follow its stable release.

Feature PRs may be squashed when appropriate, but a `develop -> main` release PR must use GitHub's **Create a merge commit** option. Squash or rebase merges fail before production deployment.

## Main merge and automatic production deployment

`.github/workflows/deploy-frontend.yml` listens for the `closed` event on PRs targeting main and proceeds only when the PR was merged.

1. Require the latest completed `전체 자동 테스트` workflow run on the exact PR head commit to be successful.
2. Validate the title version, main ancestry, and merge-parent relationship.
3. Create and push an annotated tag on the merge commit.
4. Build the `linux/amd64` static artifact image.
5. Publish the same image under release and source-SHA tags with OCI metadata.
6. Dispatch the central deployment workflow with the exact published digest.

For example, `release: v0.1.0-beta.1` publishes:

```text
ghcr.io/catchnextmoving/web-front:v0.1.0-beta.1
ghcr.io/catchnextmoving/web-front:<main merge commit SHA>
```

The central workflow receives the immutable reference rather than either tag:

```text
ghcr.io/catchnextmoving/web-front@sha256:<digest>
```

See [WEB_FRONT_CENTRAL_DEPLOYMENT.md](./WEB_FRONT_CENTRAL_DEPLOYMENT.md) for the static release switch and responsibility boundary.

## Production validation and GitHub Release

Validate:

- The central deployment workflow completed successfully
- Static files were installed and the `current` link switched successfully
- Main entry points, important hashed assets, and API connectivity work
- Existing and new browser sessions can load the expected release assets under the cache policy

The user separately requests GitHub Release publication after production validation. Merging the main PR and completing automatic deployment do not publish a GitHub Release. Publish `-beta.N` versions as GitHub pre-releases.

## Failure and rollback

- Do not move or reuse an already published tag when a later workflow step or production validation fails.
- Roll back by switching the central deployment's `current` link to the previous healthy release.
- Release code corrections under a new PATCH or next beta version.
- Do not immediately delete previous releases or hashed assets because existing browser sessions may still reference them.

## Hotfix

- Create a `hotfix/*` branch from `main`, merge it through a PR, and deploy it as a new PATCH version.
- The same release title, complete main-PR verification, and merge-commit rules apply.
- Merge the hotfix back into `develop` afterward.
