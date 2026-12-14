import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The plugin version lives only in plugin.json. A second `version` in the marketplace entry is
// silently ignored by Claude Code and drifts (claude plugin validate reports the mismatch).
test("marketplace entries carry no version; names match plugin.json", () => {
  const mp = JSON.parse(readFileSync(".claude-plugin/marketplace.json", "utf8"));
  for (const e of mp.plugins) {
    assert.equal(e.version, undefined, `${e.name}: remove version from the marketplace entry`);
    const pj = JSON.parse(readFileSync(`${e.source}/.claude-plugin/plugin.json`, "utf8"));
    assert.equal(pj.name, e.name);
    assert.match(pj.version, /^\d+\.\d+\.\d+$/);
  }
});
