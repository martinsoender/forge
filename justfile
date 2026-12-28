default:
    @just --list

setup:
    cargo fetch
    cd web && pnpm install
    if [ -z "${CI:-}" ] && ! git config --get core.hooksPath >/dev/null && [ ! -e "$(git rev-parse --git-path hooks/pre-commit)" ]; then git config --local core.hooksPath .githooks; fi

dev:
    #!/usr/bin/env bash
    set -eu
    pdp=""
    if [[ -z "${CERBOS_URL:-}" ]]; then
        binary=$(node -p 'require("./web/node_modules/cerbos").binaryPath')
        "$binary" server --config=cerbos/config.yaml --log-level=warn &
        pdp=$!
    fi
    (cd web && exec pnpm dev) &
    frontend=$!
    trap 'kill "$frontend" $pdp 2>/dev/null || true' EXIT
    cargo run

format:
    cargo fmt --all
    cd web && pnpm format

cerbos:
    web/node_modules/.bin/cerbos server --config=cerbos/config.yaml

generate mode="write":
    #!/usr/bin/env bash
    set -euo pipefail
    tmp=$(mktemp -d)
    trap 'rm -f "$tmp/api.json" "$tmp/schema.d.ts"; rmdir "$tmp"' EXIT
    cargo run --quiet -- openapi > "$tmp/api.json"
    web/node_modules/.bin/openapi-typescript "$tmp/api.json" -o "$tmp/schema.d.ts"
    if [[ "{{mode}}" == check ]]; then
        diff -u web/src/api/schema.d.ts "$tmp/schema.d.ts"
    else
        cp "$tmp/schema.d.ts" web/src/api/schema.d.ts
    fi

check:
    #!/usr/bin/env bash
    set -eu
    if [[ "${CI:-}" == true || "${CI:-}" == 1 ]]; then exec node scripts/ci.mjs check; fi
    cargo fmt --all --check
    cargo clippy --all-targets -- -D warnings
    just generate check
    cd web && pnpm check

test:
    #!/usr/bin/env bash
    set -eu
    if [[ "${CI:-}" == true || "${CI:-}" == 1 ]]; then exec node scripts/ci.mjs test; fi
    node --test scripts/ci.test.mjs
    web/node_modules/.bin/cerbos compile cerbos/policies
    cargo test
    cd web && pnpm test

ci base=env_var_or_default("CI_BASE_SHA", ""):
    node scripts/ci.mjs all {{quote(base)}}

build:
    cd web && pnpm build
    cargo build --release
    test -s web/dist/index.html
