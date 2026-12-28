import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Keep selection independent from process execution so the boundary cases are testable.
export function plan(files, mode = "all", exists = existsSync) {
  const commands = [];
  const check = mode !== "test";
  const test = mode !== "check";
  const web = files.filter((f) => f.startsWith("web/")).map((f) => f.slice(4));
  const sources = web.filter((f) => f.startsWith("src/"));
  const shared = web.some((f) =>
    /^(package\.json|pnpm-lock\.yaml|vite\.config\.ts|tsconfig\.json)$/.test(f),
  );
  const rust = files.some(
    (f) => /^(server\/|Cargo\.(toml|lock)$)/.test(f) || f === "web/src/features/home/projects.json",
  );
  const policy = files.some((f) => f.startsWith("cerbos/"));
  const tooling = files.some((f) => f === "justfile" || f.startsWith("scripts/ci."));
  const run = (...args) => commands.push(args);
  const pkg = (...args) => run("pnpm", ...args);

  if (test && tooling) run("node", "--test", "scripts/ci.test.mjs");
  if (policy) run("web/node_modules/.bin/cerbos", "compile", "cerbos/policies");
  if (check && rust) {
    run("cargo", "fmt", "--all", "--check");
    run("cargo", "clippy", "--all-targets", "--", "-D", "warnings");
  }
  if (
    check &&
    (rust ||
      web.includes("src/api/schema.d.ts") ||
      web.includes("package.json") ||
      web.includes("pnpm-lock.yaml"))
  ) {
    run("just", "generate", "check");
  }
  if (test && rust) run("cargo", "test", "--locked", "-p", "app-server");

  if (check && (shared || sources.length)) pkg("exec", "tsc", "--noEmit");
  if (test) {
    // Removed modules no longer appear in Vite's current import graph.
    if (shared || sources.some((f) => !exists("web/" + f))) pkg("test");
    else if (sources.length)
      pkg(
        "exec",
        "vitest",
        "related",
        "--run",
        "--environment",
        "node",
        "--passWithNoTests",
        ...sources,
      );

    // Playwright loads the app over HTTP, so its import graph cannot see UI dependencies.
    const preview =
      shared ||
      web.includes("index.html") ||
      web.includes("playwright.config.ts") ||
      sources.some(
        (f) =>
          !/\.test\.tsx?$/.test(f) &&
          !/^src\/(health\.ts|HealthPage\.tsx|api\/|features\/auth\/Hanko\.tsx)/.test(f),
      );
    if (preview || web.some((f) => f.startsWith("e2e/") && !f.endsWith(".spec.ts")))
      pkg("test:e2e");
    else {
      const specs = web.filter(
        (f) => f.startsWith("e2e/") && f.endsWith(".spec.ts") && exists("web/" + f),
      );
      if (specs.length) pkg("exec", "playwright", "test", ...specs);
    }
  }
  return commands;
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [mode = "all", base = process.env.CI_BASE_SHA] = process.argv.slice(2);
  if (!["check", "test", "all"].includes(mode) || !base || base.startsWith("-")) {
    throw new Error("Provide CI_BASE_SHA or run just ci <base-ref> with the base commit fetched.");
  }
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trimEnd();
  const ancestor = git("merge-base", base, "HEAD");
  const files = git("diff", "--no-renames", "--name-only", "-z", ancestor, "HEAD", "--")
    .split("\0")
    .filter(Boolean);
  console.log("Comparing", ancestor, "to HEAD:", files.length, "changed files");
  const commands = plan(files, mode);
  if (!commands.length) console.log("No affected checks or tests.");
  // Cargo commands share a target lock. Run those in order alongside independent web checks.
  const groups = Object.groupBy(commands, ([command]) =>
    ["cargo", "just"].includes(command) ? "rust" : "other",
  );
  async function run([command, ...args]) {
    console.log(">", command, ...args);
    const child = spawn(command, args, {
      cwd: command === "pnpm" ? "web" : ".",
      stdio: "inherit",
      env: { ...process.env, CI: "true" },
    });
    const [code] = await once(child, "exit");
    if (code !== 0) process.exitCode = 1;
  }
  await Promise.all([
    (async () => {
      for (const command of groups.rust ?? []) await run(command);
    })(),
    ...(groups.other ?? []).map(run),
  ]);
}
