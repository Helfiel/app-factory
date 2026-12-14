import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { isProtected } from "../scripts/protect-files.mjs";

const script = fileURLToPath(new URL("../scripts/protect-files.mjs", import.meta.url));

test("blocks env files and keys", () => {
  for (const p of [".env", ".env.local", "apps/api/.env", "apps/api/.env.production", "certs/a.pem"]) {
    assert.equal(isProtected(p), true, p);
  }
});

test("allows .env.example and ordinary files", () => {
  for (const p of [".env.example", "apps/api/.env.example", "src/env.ts", "README.md"]) {
    assert.equal(isProtected(p), false, p);
  }
});

test("honours per-repo extra patterns", () => {
  assert.equal(isProtected("data/raw/2026/x.json", ["data/raw/**"]), true);
  assert.equal(isProtected("data/silver/x.json", ["data/raw/**"]), false);
});

test("hook exits 2 on a protected path and 0 otherwise", () => {
  const run = (file) =>
    spawnSync("node", [script], {
      input: JSON.stringify({ tool_input: { file_path: file }, cwd: "/repo" }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: "/repo" },
    }).status;
  assert.equal(run("/repo/.env"), 2);
  assert.equal(run("/repo/src/app.ts"), 0);
});
