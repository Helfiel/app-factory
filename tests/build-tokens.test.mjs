import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contrast, checkContrast, buildCss } from "../template/tools/design/build-tokens.mjs";

const brand = JSON.parse(readFileSync(new URL("../template/docs/design/brand.json", import.meta.url), "utf8"));

test("contrast matches WCAG reference values", () => {
  assert.equal(contrast("#000000", "#FFFFFF").toFixed(1), "21.0");
  assert.equal(contrast("#FFFFFF", "#FFFFFF").toFixed(1), "1.0");
  assert.equal(contrast("#777777", "#FFFFFF").toFixed(2), "4.48");
});

test("the template's default brand passes every contrast check", () => {
  assert.deepEqual(checkContrast(brand), []);
});

test("a low-contrast accent is reported", () => {
  const bad = structuredClone(brand);
  bad.accent.light = "#B0F0E0";
  assert.ok(checkContrast(bad).some((f) => f.startsWith("light accent")));
});

test("generated CSS exposes tokens to Tailwind 4 and both themes", () => {
  const css = buildCss(brand);
  assert.match(css, /@theme inline/);
  assert.match(css, /--color-accent: var\(--accent\);/);
  assert.match(css, /\.dark \{/);
  assert.match(css, /--radius-chart: 0px;/);
  assert.match(css, /tabular-nums/);
});
