import { test } from "node:test";
import assert from "node:assert/strict";
import { compareVersions, readStatus, parseCopierAnswers, summarize } from "../scripts/status.mjs";

test("compareVersions", () => {
  assert.equal(compareVersions("0.13.0", "0.14.0"), -1);
  assert.equal(compareVersions("0.14.0", "0.14.0"), 0);
  assert.equal(compareVersions("1.0", "0.99.9"), 1);
  assert.equal(compareVersions("0.9.0", "0.10.0"), -1);
});

test("readStatus reads front matter and JSON", () => {
  assert.equal(readStatus("---\nstatus: draft\n---\nx"), "draft");
  assert.equal(readStatus('{"status":"approved"}'), "approved");
  assert.equal(readStatus(null), null);
  assert.equal(readStatus("no front matter"), null);
});

test("parseCopierAnswers", () => {
  const a = parseCopierAnswers("_commit: 43567ef\n_src_path: gh:Helfiel/app-factory\ndatabase: postgres\n");
  assert.deepEqual(a, { commit: "43567ef", src: "gh:Helfiel/app-factory", database: "postgres" });
  assert.equal(parseCopierAnswers(null), null);
});

const base = { version: "0.14.0", latest: { version: "0.14.0", rulesVersion: "2" }, hasRulesDir: true, rulesVersion: "2", rules: ["00-core.md", "05-project-setup.md", "10-ui.md", "20-planning.md", "30-security.md"], copier: { commit: "abc" }, docs: {}, checks: [] };

test("summarize: healthy has no warnings", () => {
  assert.equal(summarize(base).warnings.length, 0);
});

test("summarize: outdated plugin, missing rules, draft docs, failed check warn", () => {
  const r = summarize({ ...base, version: "0.13.0", rules: ["00-core.md"], docs: { brief: "draft" }, checks: [{ name: "decision log", ok: false, output: "x" }] });
  assert.equal(r.warnings.length, 4);
});

test("summarize: outdated warning points at the stale snapshot procedure", () => {
  const w = summarize({ ...base, version: "0.13.0" }).warnings[0];
  assert.match(w, /plugin-updates\.md/);
  assert.match(w, /snapshot/);
});

test("summarize: unknown latest is not reported as ok", () => {
  const r = summarize({ ...base, latest: null });
  assert.ok(r.lines.some((l) => l.includes("unknown")));
  assert.ok(!r.lines.some((l) => l.includes("up to date")));
});

test("summarize: outdated or unmarked rules warn", () => {
  assert.equal(summarize({ ...base, rulesVersion: "1" }).warnings.length, 1);
  assert.equal(summarize({ ...base, rulesVersion: null }).warnings.length, 1);
});
