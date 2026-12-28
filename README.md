# Forge

Forge is a SolidJS application served by Rust and Axum. Explore the UI locally without a database or account.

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

Forge uses a single Rust crate and a single web package. Keep HTTP handlers thin, business rules in feature modules and SQL close to the feature that owns it. Extract shared crates only when there is a second consumer. Avoid adding services or libraries for hypothetical requirements.

## Suggested layout

- `web/src/features/` contains feature UI, queries and tests. Route modules compose features.
- `web/src/components/{ui,composite,layout}/` holds shared UI. Keep tokens in `web/src/styles/`.
- `web/src/api/` contains the generated contract and a handwritten client wrapper.
- `server/src/` contains startup, configuration, authentication and feature modules.
- `server/migrations/` holds ordered SQLx migrations. Browser journeys live in `web/e2e/`.
- Keep `justfile`, `render.yaml`, lockfiles and `.env.example` under version control. Ignore real credentials.

## Local development

Run the executable setup script from the repository root. It uses rustup for stable Rust, rustfmt and Clippy, accepts Node 22.13+ and uses Homebrew for missing tools on macOS. It enables pnpm through Corepack if pnpm is missing.

```sh
./.setup
# Or set up and start the development environment in one command
./.setup --dev
```

Open the URL Vite prints. Vite proxies `/api` to Axum on port 3000. `just dev` also starts the pinned Cerbos policy decision point on loopback using `cerbos/config.yaml`. To run the pieces separately use `just cerbos`, `cargo run` and `cd web && pnpm dev` from the repository root in separate terminals.

## Authentication and authorization

For live sign-in, allow the Vite origin in Hanko and set the same public Hanko project origin in both files. See [.env.example](.env.example) and [web/.env.example](web/.env.example).

- Set `HANKO_API_URL` in the root `.env` for debug builds of Axum.
- Set `VITE_HANKO_API_URL` in `web/.env.local` for Vite. Restart both processes after editing.
- Cerbos defaults to `http://127.0.0.1:3592`. Export `CERBOS_URL` in the shell before `just dev` to use an existing PDP. Use a private, trusted endpoint with the [account policy](cerbos/policies/account.yaml). Only loopback endpoints can use HTTP.

The browser sends the Hanko session cookie to the same-origin API. For each `GET /api/users/{account}/projects`, Axum sends only the session token to Hanko's `/sessions/validate` endpoint. An explicit Bearer header takes precedence over the `hanko` cookie. Axum derives the principal from the verified UUID, assigns the user role and checks the `list_projects` action with Cerbos. Only an explicit allow for the signed-in user's account returns data. Missing or invalid sessions return 401, denied access returns 403 and unavailable dependencies return 503. The health endpoint remains public.

The projects are synthetic and identical for all accounts. Replace the fixture with an account-scoped query when adding persistence. Other profile and session management operations still use Hanko Elements directly.

Without a Vite Hanko URL the development preview uses code `123456` and loads fixtures locally. It cannot grant access to the Rust API. Release builds disable preview. Set the Vite URL at build time and the server variables at runtime. No Hanko admin key is needed.

## Verification

- `just generate` exports the Rust OpenAPI contract and regenerates the TypeScript client types. `just check` checks generated contract drift, Rust formatting, Clippy and TypeScript.
- `just test` runs policy tests, Rust tests with isolated local HTTP stubs and Vitest. With the local PDP running, use `TEST_CERBOS_URL=http://127.0.0.1:3592 cargo test real_policy -- --ignored` for the integration test.
- For preview browser tests, run `cd web && VITE_HANKO_API_URL='' pnpm dev` and in another terminal run `cd web && pnpm test:e2e` with Playwright Chromium installed. Set `PREVIEW_URL` if Vite uses a port other than 5173.
- `just build` builds the web assets and release binary. Run `./target/release/app-server` from the root with port 3000 free. Check `/api/health` for `ok`.

## CI and release

- Run `just ci <base-ref>` or set `CI_BASE_SHA`. Fetch the base and its shared history with HEAD. CI selects tests from the committed diff against the merge base. Frontend unit tests follow imports, UI changes run the preview journeys, and Rust changes run the affected crate. Shared dependencies can expand the selection. Install Playwright Chromium before CI runs browser tests.
- Local setup enables the pre-commit hook when no existing hook configuration would be replaced. Oxlint and Oxfmt check staged files. Use `just format` to apply formatting intentionally.
- GitHub hosts source and reviews. Render owns builds and deployment. Use both toolchains in Render and fail the build when a required check fails. Record pre-merge verification in the PR.
- Bind to Render's assigned port. Keep the public health endpoint, API errors and SPA fallback distinct. Run migrations once in a controlled release step and document rollback for releases involving persisted data.
- After an authorized release, verify the deployed revision, health and Dash0 error rate.

See the [agent instructions](AGENTS.md) for contribution rules and the [design guide](DESIGN.md) for UI guidance.
