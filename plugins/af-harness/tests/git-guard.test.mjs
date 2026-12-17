import { test } from "node:test";
import assert from "node:assert/strict";
import { classify } from "../scripts/git-guard.mjs";
import { approvalLevel } from "../scripts/approvals.mjs";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("denies force pushes", () => {
  for (const c of ["git push --force origin main", "git push -f", "git push --force-with-lease origin x"]) {
    assert.equal(classify(c)?.decision, "deny", c);
  }
});

test("strict level asks before new branches; auto lets them through", () => {
  for (const c of ["git checkout -b feature/x", "git switch -c x", "git branch topic"]) {
    assert.equal(classify(c, "strict")?.decision, "ask", c);
    assert.equal(classify(c, "auto"), null, c);
    assert.equal(classify(c), null, c); // default is auto
  }
});

test("asks before hard resets, clean -f and destructive SQL at every level", () => {
  for (const c of ["git reset --hard HEAD~1", "git clean -fd", "psql -c 'DROP TABLE users'", "psql -c 'truncate table t'"]) {
    for (const lvl of ["auto", "strict"]) assert.equal(classify(c, lvl)?.decision, "ask", c);
  }
});

test("denies stay denied at every level", () => {
  for (const lvl of ["auto", "strict"]) {
    assert.equal(classify("git push --force", lvl)?.decision, "deny");
    assert.equal(classify("cat .env", lvl)?.decision, "deny");
  }
});

test("approvalLevel: default auto, file, env override, invalid fails closed", () => {
  const root = mkdtempSync(join(tmpdir(), "af-"));
  assert.equal(approvalLevel(root, {}).level, "auto");
  mkdirSync(join(root, ".claude"));
  const f = join(root, ".claude", "af-harness.json");
  writeFileSync(f, '{"approvals":"strict"}');
  assert.equal(approvalLevel(root, {}).level, "strict");
  assert.equal(approvalLevel(root, { AF_APPROVALS: "auto" }).level, "auto");
  assert.equal(approvalLevel(root, { AF_APPROVALS: "yolo" }).level, "strict");
  assert.ok(approvalLevel(root, { AF_APPROVALS: "yolo" }).warning);
  writeFileSync(f, "{oops");
  assert.equal(approvalLevel(root, {}).level, "strict");
  writeFileSync(f, '{"approvals":"off"}');
  assert.ok(approvalLevel(root, {}).warning);
});

test("lets ordinary commands through", () => {
  for (const c of ["git push origin main", "git status", "git branch -a", "git checkout main", "pnpm test", "git commit -m 'drop table docs'"]) {
    assert.equal(classify(c), null, c);
  }
});

test("denies reading a real env file, allows .env.example and unrelated commands", () => {
  for (const c of ["cat .env", "cat apps/api/.env.local", "tail -n 5 ./.env.production", "grep KEY .env", "source .env", "Get-Content .env", 'cat "$PWD/.env"']) {
    assert.equal(classify(c)?.decision, "deny", c);
  }
  for (const c of ["cat .env.example", "cp .env.example .env", "git add .env.example", "ls -a", "cat src/environment.ts", "echo .envrc-note"]) {
    assert.equal(classify(c), null, c);
  }
});
