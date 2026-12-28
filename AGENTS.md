# Working in this repository

Read the [README](README.md) for architecture, commands and release workflow. Read [DESIGN.md](DESIGN.md) before changing the UI.

- Read the issue and inspect the nearest similar feature, tests, manifests and Git status. Preserve unrelated work. Make the smallest complete change that covers the expected behavior and its most important failure case.
- Preserve Solid reactivity. Read reactive props through `props.name` or `splitProps`. Derive values with accessors or memos. Scope remote cache keys by identity or workspace and clear sensitive data on identity changes.
- Define API payloads in Rust and regenerate clients after contract changes. Keep errors structured and free of internal details. Validate input and authorize each protected operation on the server. Test unauthenticated and cross-user requests.
- Bind SQL parameters, cap result sizes and use transactions for related writes. Add versioned migrations and preserve applied migrations and rollout compatibility.
- Keep credentials server-side and out of agent workspaces. Use synthetic data for tests and previews. Exclude credentials, request bodies and personal data from telemetry.
- Add a regression test for bug fixes. Use Cargo for domain and permission rules, isolated PostgreSQL for SQL behavior, Vitest for UI logic and Playwright for important workflows. Measure performance changes before and after.
- Run relevant checks before opening a PR. Follow the design review checklist for UI changes. Report the checks actually run, remaining risks and any migration or configuration steps.
- Keep one deployable application. Use the existing Render workflow and do not introduce GitHub Actions, Entire or Depot.
