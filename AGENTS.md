# Working in this repository

Build a fast, keyboard-friendly web application that one developer or coding agent can run and verify locally. Keep a single repository and one deployable application. Read [DESIGN.md](./DESIGN.md) before changing any user interface.

## Start here

1. Read the issue and inspect the nearest similar feature, tests, manifests and Git status. Preserve unrelated work.
2. Identify one observable outcome and the most important failure case. Make the smallest complete change that covers both.
3. Use existing commands and conventions. The layout and recipes below are targets for a new repository. Check what exists before running them. Never report a missing check as passing.
4. Verify the change and report what changed, checks run, remaining risks and any migration or configuration steps.

## Default architecture

| Area | Decision |
| --- | --- |
| Browser | SolidJS, strict TypeScript, Vite, Solid Router |
| UI | Solid UI components in the repository, Tailwind CSS, Kobalte and corvu primitives, Lucide Solid |
| State | Solid signals and stores for local state, TanStack Solid Query for remote data, TanStack Table for complex tables |
| Server | Rust, Axum, Tokio, Serde. One application serving the API and compiled frontend |
| Data | Render PostgreSQL, SQLx and versioned SQL migrations |
| Contract | REST under `/api`, Utoipa OpenAPI, openapi-typescript and openapi-fetch |
| Authentication | Hanko Elements for sign-in and profile screens. Axum verifies sessions |
| Authorization | Cerbos evaluates access policies. Axum enforces the decision on each protected operation |
| Operations | GitHub for source and reviews, Render for builds and deployment, Dash0 via OpenTelemetry |
| Optional infrastructure | Cloudflare DNS and CDN, private R2 storage when files are needed, Render workers or cron when needed |
| Future clients | Tauri 2 for desktop and mobile. Keep platform access behind adapters |

Start with a single Rust crate and a single web package. Keep HTTP handlers thin, business rules in feature modules and SQL close to the feature that owns it. Extract shared crates only when there is a second consumer. Avoid adding services or libraries for hypothetical requirements.

## Suggested layout

- `web/src/features/` contains feature UI, queries and tests. Route modules compose features.
- `web/src/components/{ui,composite,layout}/` holds shared UI. Keep tokens in `web/src/styles/`.
- `web/src/api/` contains the generated contract and a handwritten client wrapper.
- `server/src/` contains startup, configuration, authentication and feature modules.
- `server/migrations/` holds ordered SQLx migrations. Keep browser journeys in `tests/e2e/`.
- Keep `justfile`, `render.yaml`, lockfiles and `.env.example` under version control. Ignore real credentials.

## Local workflow

Use Cargo and pnpm. Expose the following recipes through Just when scaffolding. Keep each underlying command usable independently.

| Recipe | Expected behaviour |
| --- | --- |
| `just setup` | Check toolchains, install locked dependencies, validate local configuration and prepare a development database |
| `just dev` | Start Axum and Vite together. Proxy `/api` to Axum in development |
| `just generate` | Export OpenAPI from Rust and regenerate TypeScript types deterministically |
| `just check` | Check formatting, Clippy, Solid lint rules, TypeScript and generated contract drift |
| `just test` | Run Rust and Vitest suites with isolated test data |
| `just test-e2e` | Run Playwright against a disposable test environment |
| `just build` | Build Vite assets and the Rust release binary, then verify the packaged asset path |

For initial setup, use local PostgreSQL or an isolated development database. Keep setup repeatable and non-destructive. Do not require Docker or production accounts for everyday UI work. Document required environment variable names and provide synthetic fixtures.

## Implementation rules

- Preserve Solid reactivity. Access reactive props through `props.name` or `splitProps`. Derive values with accessors or memos. Reserve effects for external side effects.
- Keep remote state in the query cache. Scope query keys by user or workspace when relevant. Clear sensitive cached data when identity changes. Roll back failed optimistic changes.
- Define API payloads in Rust. Regenerate clients after contract changes. Never edit generated output by hand. Keep API failures structured, stable and free of internal details.
- Validate input on the server. Verify identity and resource access on every protected operation, including downloads. Never trust a client-supplied owner or role. Test unauthenticated and cross-user requests.
- Bind SQL parameters, cap result sizes and use transactions for related writes. Add migrations for schema changes. Preserve applied migrations and keep releases compatible with the previous schema during rollout.
- Keep credentials server-side. Treat browser bundles and packaged native apps as public. Use synthetic data for tests and previews. Never expose production secrets to coding agents.
- Instrument important requests with Rust tracing and OpenTelemetry. Correlate browser and server spans using trace context. Exclude credentials, request bodies and personal data from Dash0. Avoid unbounded metric labels.
- For performance changes, measure the affected interaction, query or build before and after. Prefer fixing the measured bottleneck over adding caching infrastructure.

## Verification and release

- Add a regression test for bug fixes. Use Cargo tests for permissions and domain rules, real isolated PostgreSQL for SQL behaviour, Vitest for UI logic and Playwright for important workflows.
- For UI changes, follow the review checklist in the design guide. Include screenshots when they clarify a change.
- Agents run checks before opening a PR and investigate failures. GitHub hosts code and reviews. Do not introduce GitHub Actions. Entire and Depot are outside the default setup.
- Configure Render to run compatible checks before publishing a build. Ensure the build environment has both toolchains. Fail the build on a failed check. A post-merge build cannot enforce pre-merge checks. Record local verification in the PR.
- Serve static assets and the SPA fallback separately from API routes. Unknown API paths must return API errors. Bind to Render's assigned port. Use a health endpoint and run migrations once in a controlled release step.
- Keep deployment credentials out of agent workspaces. Verify the deployed revision, health and Dash0 error rate after an authorised release. Document a safe rollback for changes involving persisted data.
