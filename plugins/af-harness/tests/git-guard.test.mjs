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
