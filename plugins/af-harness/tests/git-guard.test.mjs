import { test } from "node:test";
import assert from "node:assert/strict";
import { classify } from "../scripts/git-guard.mjs";

test("denies force pushes", () => {
  for (const c of ["git push --force origin main", "git push -f", "git push --force-with-lease origin x"]) {
    assert.equal(classify(c)?.decision, "deny", c);
  }
});

test("asks before branches, hard resets, clean -f and destructive SQL", () => {
  for (const c of [
    "git checkout -b feature/x",
    "git switch -c x",
    "git branch topic",
    "git reset --hard HEAD~1",
    "git clean -fd",
    "psql -c 'DROP TABLE users'",
    "psql -c 'truncate table t'",
  ]) {
    assert.equal(classify(c)?.decision, "ask", c);
  }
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
