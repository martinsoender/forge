# Forge

A SolidJS page checks a Rust API and lets you retry. Axum serves the Vite build in production. No accounts, secrets or database are needed for this first feature.

## Local development

Install stable Rust with rustfmt and Clippy, Node 22.13+ with Corepack enabled, and Just. Run from the repository root.

```sh
just setup
just dev
```

Open the URL Vite prints. It forwards /api to port 3000. Alternatively run `cargo run` and `cd web && pnpm dev` in separate terminals after setup.

## Verification

Run `just check`, `just test` and `just build`. Stop the dev server and run `./target/release/app-server` from the root. Visit http://localhost:3000 and verify that Check again returns Connected. Commit Cargo.lock and web/pnpm-lock.yaml after the first successful setup.

## Scope

[Agent instructions](AGENTS.md) and [design guide](DESIGN.md) describe the target architecture. This starter implements the health check only. Add Solid UI as components are needed. Database, authentication, browser tests, API generation, observability and deployment are future work. No GitHub Actions are configured.
