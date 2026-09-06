# AGENT_CONTEXT

- Project name: `catchnexttrading`
- This codebase: `WEB-FRONTEND`
- This project is planned for multilingual support; for now, only Korean (`ko`) and English (`en`) are supported.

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
- Do not call APIs directly inside UI components. Use an API layer (e.g., `src/lib/api`) and define request/response types.
- Separate server state and UI state. Keep fetched data in a server-state pattern and local UI interactions in component/local state.
- Every user-facing async view must handle `loading`, `error`, `empty`, and `success` states.
- Keep components single-responsibility. Page components should focus on composition, while feature logic lives in feature modules.
- Design and code for future extension and convenient maintenance, not only for the current prototype screen.
- Split code by responsibility once a file starts mixing page layout, shared components, feature logic, API types, and utilities.
- Prefer feature/page boundaries such as `pages`, `components`, `features`, `lib/api`, `utils`, and shared `types` over dumping everything into `App.tsx`.
- Keep `App.tsx` focused on app-level composition, routing, and top-level state wiring. It should not become a large feature implementation file.
- Avoid copy-paste UI logic. Extract reusable components only when they represent a real repeated concept or a stable product boundary.
- Name types and props around product concepts, not temporary UI details, so the code can grow with auth, search history, multi-asset results, and future routing.
- Avoid `any` unless there is a documented reason. Keep strong typing at boundaries (API payloads, form values, route params).
- Do not hardcode user-visible strings. Follow i18n key-based messages and update both `ko` and `en` together.
- Error UX must be actionable. Show clear next steps (retry, check input, or contact support) instead of silent failures.
- Apply performance guardrails for chart/image flows (size checks, efficient rendering, stable list keys).
- Maintain minimum accessibility standards: semantic HTML, label-input association, keyboard navigation, and visible focus states.
- Rely on the GitHub PR workflow for full automated tests, lint, typecheck, and build. Do not rerun them locally merely because the user requests a PR. Run targeted local checks only when needed for implementation or diagnosis, or when explicitly requested by the user. Manual core-flow validation is not a mandatory prerequisite for every PR; perform it when relevant to the change or explicitly requested.

## 2-1) File and Module Boundary Rules
- Create new pages as separate files under `src/pages/{domain}/{PageName}.tsx` by default. Use the existing product domain name such as `home`, `workspace`, `community`, or `admin`; do not put full page JSX directly inside `App.tsx`, even for a simple route.
- Keep `App.tsx` focused on routing, top-level state wiring, and global modal/toast composition. Page layout and detailed UI logic should live in page/component/API modules.
- Small helper components that are used only by one page may stay beside that page under `src/pages/{domain}`. Domain-owned state, flows, and reusable UI belong under `src/features/{domain}`. Keep `src/components` for UI genuinely shared by multiple domains.
- Group tests under `scripts/{domain}` using the same domain names as production code. Keep only cross-domain infrastructure tests under folders such as `scripts/api` or `scripts/common`.
- Put API calls in domain-specific files under `src/lib/api/{domain}.ts`. Examples: `auth.ts`, `chat.ts`, `marketData.ts`, and future `identity.ts`, `payment.ts`, `credit.ts`.
- Keep API request/response types close to the API file when possible. Promote only cross-domain shared types to `src/types.ts` or another shared type file.
- Put user-facing strings in i18n files by feature/screen boundary. Examples: shared navigation in `common.ts`, auth in `auth.ts`, home in `home.ts`, workspace in `workspace.ts`; add `account.ts`, `payment.ts`, or `credit.ts` as those areas grow.
- When adding a new i18n file, wire it into `src/i18n/messages.ts` by updating the `MessageKey` union and `messages` merge, and add both `ko` and `en` entries.
- Global types such as `Translator`, `Page`, and app-wide event handler types may live in `src/types.ts`. Props used by only one screen should stay near that file.
- Follow the current global CSS approach (`src/App.css`, `src/index.css`), but prefix classes by page or feature for new screens. Examples: `account-*`, `workspace-*`, `payment-*`.
- Treat a file as ready for splitting when it starts mixing page layout, API calls, data transformation, modal state, and style-dependent UI logic.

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
- The agent must never merge a PR. PR review, approval, and merge are performed exclusively by the user.
- Do not delete a PR branch after the user merges it unless the user explicitly requests branch cleanup.
- If branch creation, push, PR creation, or checks are blocked by permissions, remote configuration, or external failures, do not bypass the workflow. Report the blocker and the next safe action.
- Direct changes to the default branch are allowed only when the user explicitly requests an exception.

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
- Keep this file and `DOCS/ko/AGENT_ko.md` semantically aligned when either one changes.
