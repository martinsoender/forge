default:
    @just --list

setup:
    cargo fetch
    cd web && pnpm install

dev:
    #!/usr/bin/env bash
    set -eu
    (cd web && exec pnpm dev) &
    frontend=$!
    trap 'kill "$frontend" 2>/dev/null || true' EXIT
    cargo run

format:
    cargo fmt --all
    cd web && pnpm format


check:
    cargo fmt --all --check
    cargo clippy --all-targets -- -D warnings
    cd web && pnpm check

test:
    cargo test
    cd web && pnpm test

build:
    cd web && pnpm build
    cargo build --release
    test -s web/dist/index.html
