import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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

test("blocks more secret file names; template env example stays editable", () => {
  for (const p of ["id_rsa", "home/.ssh/id_ed25519", "certs/a.p12", "credentials.json", ".netrc"]) {
    assert.equal(isProtected(p), true, p);
  }
  assert.equal(isProtected("template/.env.example.jinja"), false);
});

test("Read is blocked on secrets but per-repo extra patterns stay readable", () => {
  const dir = mkdtempSync(join(tmpdir(), "af-"));
  mkdirSync(join(dir, ".claude"));
  writeFileSync(join(dir, ".claude", "protected-paths.json"), JSON.stringify({ patterns: ["data/raw/**"] }));
  const run = (tool_name, file) =>
    spawnSync("node", [script], {
      input: JSON.stringify({ tool_name, tool_input: { file_path: join(dir, file) }, cwd: dir }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
    }).status;
  assert.equal(run("Read", ".env"), 2);
  assert.equal(run("Read", "data/raw/x.json"), 0);
  assert.equal(run("Write", "data/raw/x.json"), 2);
});
