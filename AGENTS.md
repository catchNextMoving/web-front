# AGENT_CONTEXT

- Project name: `catchnexttrading`
- This codebase: `WEB-FRONTEND`
- Public product screens support Korean (`ko`) and English (`en`). Administrator pages are Korean-only and do not require multilingual support.

## 1) Project Overview
`catchnexttrading` is a service that finds historical chart patterns similar to a chart image uploaded by a user.

The user uploads a chart screenshot, and the system analyzes the chart state and flow, then searches historical market data for sections that show similar movements.

The first implementation focuses on crypto market data, especially Binance-based candle data. However, the product and frontend architecture must keep future expansion in mind, including stocks, ETFs, indices, forex, and other asset classes.

The core goal is not to provide a simple trading alarm.  
It is to identify similar historical patterns from chart data and help users reference what kinds of movements followed those patterns.

Current architecture:

- Spring Boot backend server
- React-based frontend
- Python-based data analysis / AI server

The Spring Boot server handles REST APIs, authentication, business logic, data access, and market data provider integrations. Binance is the first priority provider, but backend and frontend boundaries should avoid Binance-only assumptions where possible.

The Python server handles chart image analysis, pattern extraction, data analysis, and similarity calculation.  
It may use libraries such as OpenCV, NumPy, and PyTorch.

The frontend is built with React + TypeScript + Vite, and handles chart upload, search requests, result visualization, and interaction UI.

Service identity: "Historical Market Chart Similarity Search"

## 1-1) Market Data Expansion Principles
- Treat Binance crypto data as the current first data source, not as the permanent product boundary.
- Keep reusable frontend components and API types generic enough for multiple asset classes.
- Prefer market-neutral fields such as `assetClass`, `market`, `symbol`, `exchange`, `timeframe`, and `dataProvider`.
- Avoid hardcoding crypto-only wording in shared UI unless the specific screen is intentionally crypto-only.
- When adding filters, result cards, chart labels, or API payloads, consider whether the same structure can represent stock charts later.

## 2) Frontend Quality Rules (React + TypeScript + Vite)
- Do not call APIs directly inside UI components. Use an API layer (e.g., `src/modules/{domain}/api`) and define request/response types.
- Separate server state and UI state. Keep fetched data in a server-state pattern and local UI interactions in component/local state.
- Every user-facing async view must handle `loading`, `error`, `empty`, and `success` states.
- Keep components single-responsibility. Page components should focus on composition, while feature logic lives in feature modules.
- Design and code for future extension and convenient maintenance, not only for the current prototype screen.
- Split code by responsibility once a file starts mixing page layout, shared components, feature logic, API types, and utilities.
- Prefer domain modules with necessary internal layers under `src/modules`, plus `src/app` and `src/shared`, over global folders grouped by file type.
- Keep `App.tsx` focused on app-level composition, routing, and top-level state wiring. It should not become a large feature implementation file.
- Avoid copy-paste UI logic. Extract reusable components only when they represent a real repeated concept or a stable product boundary.
- Name types and props around product concepts, not temporary UI details, so the code can grow with auth, search history, multi-asset results, and future routing.
- Avoid `any` unless there is a documented reason. Keep strong typing at boundaries (API payloads, form values, route params).
- Do not hardcode user-visible strings. Follow key-based messages and update both `ko` and `en` for public product screens. Exception: all administrator pages, including future admin work, use one Korean message catalogue; English translations and multilingual design are not required. See `DOCS/ko/admin/admin-ui-policy_ko.md`.
- Error UX must be actionable. Show clear next steps (retry, check input, or contact support) instead of silent failures.
- Apply performance guardrails for chart/image flows (size checks, efficient rendering, stable list keys).
- Maintain minimum accessibility standards: semantic HTML, label-input association, keyboard navigation, and visible focus states.
- Rely on the GitHub PR workflow for full automated tests, lint, typecheck, and build. Do not rerun them locally merely because the user requests a PR. Run targeted local checks only when needed for implementation or diagnosis, or when explicitly requested by the user. Manual core-flow validation is not a mandatory prerequisite for every PR; perform it when relevant to the change or explicitly requested.

## 2-1) File and Module Boundary Rules
- Organize product code by ownership under `src/modules/{domain}`. Route pages, domain UI, state/flows, API contracts, and messages belong to the same module. Add internal `pages`, `components`, `model`, and `api` folders only where needed; admin batch and account community activity may retain cohesive submodules.
- Keep `src/app` focused on app composition, routing, and locale catalogue assembly. Keep `src/shared` for product-independent HTTP/CSRF/session infrastructure, translation contracts, configuration, generic UI, and utilities. Shared code must not import app or product modules, including types.
- Cross-domain consumers must use the module's focused public entry files: `api.ts`, `model.ts`, `hooks.ts`, `ui.ts`, or `messages.ts`. Export only required symbols. Within a module, import implementation files directly rather than importing its own public entry.
- Only `src/app/AppRoutes.tsx` may import individual `modules/{domain}/pages/*Page.tsx` route entries directly. Keep lazy routes separate from runtime model/API entries so charts, editors, and payment pages are not eagerly loaded through a universal barrel.
- Product modules must not import `src/app`. Runtime domain dependencies must remain acyclic. Shared domain types stay with their owner and are exposed through its public entry; usage in several domains does not make them generic shared types.
- `workspace/model/useWorkspaceSearchFlow.ts` owns chat threads/messages, search submission orchestration, route activation, and logout coordination. The search module owns image attachment, search preferences/results, and realtime transport. Supply realtime activation through options; search owns both SSE and request polling in its API layer and must not depend on workspace. Export pure state/update types from model entries rather than forwarding them through flow hooks.
- `src/app/useApplicationSession.ts` connects authentication and identity verification. Auth emits login/session lifecycle callbacks; identity accepts a minimal verification subject and a completion callback. Neither module imports the other, even for types.
- Keep API request/response types near the owning API file. Use `shared/api` for transport infrastructure only. Modules such as payment and identity keep their own backend contracts and SDK flows.
- Put Korean and English messages together in each public product domain's `messages.ts` or a domain-owned `messages/` folder with a public `messages.ts`. Admin owns one Korean catalogue; app may register that same catalogue for both locales solely for translation-key compatibility. Assemble all catalogues and register the full key union in `src/app/i18n.ts`; translation contracts remain in `shared/i18n/schema.ts` without an upward import.
- Put tests under `scripts/{domain}`; tests may import their subject's internals and mock its concrete adapters. Keep architecture and infrastructure checks under `scripts/common` and `scripts/api`. `npm run test:architecture` checks import resolution, public boundaries, and runtime domain cycles and is included in `test:ci`.
- Keep CSS Modules with the owning UI. Keep `src/index.css` and `src/app/App.css` for existing global foundations; do not change visual behavior merely to relocate files.
- Split files when they combine page composition, data loading/mutations, dialogs, and substantial independent UI. Small page-only helpers may remain with their page. Do not add service/repository layers or empty folders without a concrete need.

## 4) Development Rules
- Prefer existing code style and patterns.
- Do not do out-of-scope refactors without explicit agreement.
- Add/update tests together with code changes whenever possible.
- Leave rationale for important decisions in PRs or commit messages.
- Use Conventional Commit prefixes for commit messages. Examples: `feat: 계정 플로우 추가`, `fix: 로그인 리다이렉트 수정`, `chore: 프론트 배포 설정 추가`, `docs: 배포 문서 정리`.
- Commit subjects may be written in Korean, but the prefix (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`) is required.

## 4-1) Branch, PR, and Merge Workflow
- Every change must be developed on a new, dedicated branch created before editing files. Do not implement changes directly on the default branch.
- Start from the latest default branch whenever it can be updated safely. If the working tree already contains uncommitted or unrelated changes, preserve them and do not mix them into a new branch or PR without explicit agreement.
- Use the branch naming convention `<type>/<short-kebab-case-description>`. Choose the prefix that matches the work, such as `feature/market-catalog`, `fix/chart-result-link`, `docs/branch-workflow`, `refactor/search-parser`, `test/search-contract`, or `chore/dependency-update`.
- Keep each branch and PR focused on one coherent change. Do not combine unrelated fixes, features, or documentation updates.
- An implementation request authorizes creating a branch, editing files, and verification only. Commit, push, and PR creation require an explicit user request.
- When the user explicitly requests a PR, inspect every document related to all changes accumulated on the branch, not only the latest request. Before committing, update any stale contract, implementation, operational, and language-counterpart documents so they match the final code.
- The PR delivery flow is: documentation sync audit and update -> review the diff -> commit -> push -> open a PR -> report the PR and GitHub check status -> stop. Local full-suite runs are not a PR creation prerequisite. Do not block PR creation or mark it as Draft solely because local automated or manual validation was not performed. Report actual CI failures and known limitations without presenting unperformed checks as passed.
- Use Conventional Commits for commits and provide the change rationale and any known limitations in the PR description. Do not add a verification or test-results section to PR descriptions.
- Do not delete a PR branch after the user merges it unless the user explicitly requests branch cleanup.
- If branch creation, push, PR creation, or checks are blocked by permissions, remote configuration, or external failures, do not bypass the workflow. Report the blocker and the next safe action.
- Direct changes to the default branch are allowed only when the user explicitly requests an exception.

## 4-1a) Research Lab workflow

This exception to section 4-1 applies only to authorized Research Lab work on `local-research`. Use it for both scheduled and interactive development.

- Verify the worktree and branch. Preserve existing changes and stage only the reviewed work. Commit each coherent, tested change locally with a Conventional Commit message.
- The local branch contains private history. Never push it directly. For each publishable change, start a separate worktree at the latest `origin/local-research` and use a unique `local-research-<date>-<topic>` branch. Transfer only reviewed changes. Exclude local records, results, connection details, identifiers, secrets and unrelated changes from files, commit history and PR text.
- Check the public diff and applicable tests. Push only the named topic branch to `catchNextMoving/web-front`, then create or resume its PR targeting only `local-research`. Follow the PR formatting rules above. Keep private-only changes local.
- Verify the repository, base and exact head SHA again. After required reviews and checks pass, merge that SHA normally and verify the remote result. If no CI applies, rely on relevant local tests and report this. Report the local commit, PR link, checks and merge status.
- Stop on conflicts, failed checks or permission errors. Never force push, bypass protection, delete branches, deploy or write to other integration branches.

## 4-2) Production Release Workflow
- Before preparing or reviewing a `develop -> main` release PR, read `DOCS/ko/deployment/RELEASE_PROCESS_ko.md` and `DOCS/ko/deployment/WEB_FRONT_CENTRAL_DEPLOYMENT_ko.md`.
- A production release PR requires an explicit user request and must use `release: vMAJOR.MINOR.PATCH` or `release: vMAJOR.MINOR.PATCH-beta.NUMBER` as its title.
- Treat the user's manual merge of the release PR as final production deployment approval. Release PRs must use **Create a merge commit**, and the agent must never merge them.
- The release PR title is the authoritative release version. Do not update `package.json` only to carry the production version.
- Publish a GitHub Release only after production validation and only when the user explicitly requests it; main merge and automatic deployment do not authorize GitHub Release publication.

## 5) Agent Working Principles
- If requirements are unclear, ask first instead of assuming.
- Check impact before changes; share verification results after changes.
- If blocked or failed, provide the cause and 1-2 alternatives.
- When writing a handoff prompt for another project, such as the main server, keep it concise and include only the core cross-project contracts, required context, and completion criteria.
- Do not prescribe implementation details that the receiving project can decide internally.

## 6) Language Note
- The user's overall working language for this project is Korean.
- This document is written in English for the agent's interpretation convenience.
- Communicate with the user in Korean unless the user explicitly requests another language.
- Keep this file and `AGENT_ko.md` semantically aligned when either one changes.
