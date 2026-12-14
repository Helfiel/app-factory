#!/usr/bin/env node
// SessionStart: remember HEAD so the Stop hook knows whether this session changed the repo.
// Stop: if the repo changed (new commits or a dirty tree) and package.json has a `verify`
// script, run it; on failure block the stop so Claude fixes the problem first.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const mode = process.argv[2];
let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}
const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd;
const dataDir = process.env.CLAUDE_PLUGIN_DATA ?? join(root, ".claude", ".af-harness");
const stateFile = join(dataDir, `head-${String(input.session_id ?? "unknown").replace(/[^\w-]/g, "")}.txt`);
const git = (...a) => spawnSync("git", a, { cwd: root, encoding: "utf8" });

const head = () => {
  const r = git("rev-parse", "HEAD");
  return r.status === 0 ? r.stdout.trim() : "";
};

if (mode === "start") {
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(stateFile, head());
  process.exit(0);
}

if (mode === "stop") {
  if (input.stop_hook_active) process.exit(0); // already continuing because of us: avoid loops
  const pkg = join(root, "package.json");
  if (!existsSync(pkg)) process.exit(0);
  let scripts = {};
  try {
    scripts = JSON.parse(readFileSync(pkg, "utf8")).scripts ?? {};
  } catch {
    process.exit(0);
  }
  if (!scripts.verify) process.exit(0);
  const start = existsSync(stateFile) ? readFileSync(stateFile, "utf8").trim() : "";
  const dirty = (git("status", "--porcelain").stdout ?? "").trim() !== "";
  if (!dirty && start && start === head()) process.exit(0); // nothing changed this session
  const r = spawnSync("pnpm", ["verify"], { cwd: root, encoding: "utf8", shell: true });
  if (r.status !== 0) {
    process.stderr.write(
      `af-harness: \`pnpm verify\` failed. Fix it before finishing (or report it to the owner with the output).\n` +
        `${(r.stdout + r.stderr).slice(-4000)}\n`,
    );
    process.exit(2);
  }
  process.exit(0);
}
