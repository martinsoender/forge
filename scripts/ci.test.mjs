import { test } from "node:test";
import assert from "node:assert/strict";
import { plan } from "./ci.mjs";
const jobs = (...paths) => plan(paths, "all", () => true).map((args) => args.join(" "));
test("docs and empty diffs skip all jobs", () => {
  assert.deepEqual(jobs("README.md"), []);
  assert.deepEqual(jobs(), []);
});
test("health changes only run type checks and related tests", () => {
  const list = jobs("web/src/health.ts");
  assert.equal(list.length, 2);
  assert.match(list[0], /tsc/);
  assert.match(list[1], /vitest related .*src\/health.ts$/);
});
test("UI tests include preview, direct spec edits stay scoped", () => {
  assert.ok(jobs("web/src/features/auth/Profile.tsx").includes("pnpm test:e2e"));
  assert.deepEqual(jobs("web/e2e/auth.spec.ts"), ["pnpm exec playwright test e2e/auth.spec.ts"]);
});
test("cross-language fixtures exercise both consumers", () => {
  const list = jobs("web/src/features/home/projects.json");
  assert.ok(list.some((x) => x.startsWith("cargo test")));
  assert.ok(list.includes("pnpm test:e2e"));
});
test("policy changes skip Rust and web suites", () => {
  assert.deepEqual(jobs("cerbos/policies/account.yaml"), [
    "web/node_modules/.bin/cerbos compile cerbos/policies",
  ]);
});
test("deleted modules and dependency changes widen only the affected suite", () => {
  assert.deepEqual(plan(["web/src/gone.ts"], "test", () => false)[0], ["pnpm", "test"]);
  const list = jobs("web/pnpm-lock.yaml");
  assert.ok(list.includes("pnpm test"));
  assert.ok(!list.some((x) => /oxfmt|oxlint|cargo test/.test(x)));
});
