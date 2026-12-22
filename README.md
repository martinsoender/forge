# Forge

A SolidJS page checks a Rust API and lets you retry. Axum serves the Vite build in production. No accounts, secrets or database are needed for this first feature.

## Local development

Run the executable setup script from the repository root. It uses rustup for stable Rust, rustfmt and Clippy, accepts Node 22.13+ and uses Homebrew for missing tools on macOS. It enables pnpm through Corepack if pnpm is missing.

```sh
./.setup
# Or set up and start both servers in one command
./.setup --dev
```

Open the URL Vite prints. It forwards /api to port 3000. Alternatively run `cargo run` and `cd web && pnpm dev` in separate terminals after setup.

## Verification

Run `just format` to apply rustfmt and Oxfmt. `just check` verifies formatting and runs Clippy, Oxlint and TypeScript.

Run `just check`, `just test` and `just build`. Stop the dev server and run `./target/release/app-server` from the root. Visit http://localhost:3000 and verify that Check again returns Connected. Commit Cargo.lock and web/pnpm-lock.yaml after the first successful setup.

## Authentication and authorization

Set the public `VITE_HANKO_API_URL` in `web/.env.local` and restart Vite to use Hanko Elements. Without it, development shows a local preview using code `123456` and production disables sign-in. Run `cd web && pnpm test:e2e` with the preview on localhost port 5173 and Playwright Chromium installed. The API health screen is available at `/health` in development.

Server integration is pending. Axum will verify the Hanko session and ask Cerbos whether the user can perform the requested action on the resource. Axum will allow the operation only if Cerbos approves it. Local UI development should remain possible without a Hanko account or a running Cerbos instance.

## Scope

[Agent instructions](AGENTS.md) and [design guide](DESIGN.md) describe the target architecture.  Add Solid UI as components are needed. Database, server authentication, API generation, observability and deployment are future work. No GitHub Actions are configured.
