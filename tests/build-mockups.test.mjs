import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseHeader, mockupTokenCss, page } from "../template/tools/design/build-mockups.mjs";

const brand = JSON.parse(readFileSync(new URL("../template/docs/design/brand.json", import.meta.url), "utf8"));
const example = readFileSync(new URL("../template/docs/design/mockups/src/_example.html", import.meta.url), "utf8");

test("parses the fragment header", () => {
  assert.deepEqual(parseHeader(example), { title: "Example page", epic: "E00", status: "live" });
});

test("token CSS for mockups has no Tailwind-only at-rules", () => {
  const css = mockupTokenCss(brand);
  assert.doesNotMatch(css, /@theme|@custom-variant/);
  assert.match(css, /--radius-md: 8px;/);
  assert.match(css, /\.dark \{/);
});

test("built page is self-contained and keeps data-ac markers", () => {
  const html = page({ fragment: example, header: parseHeader(example), tokenCss: "/*t*/", kitCss: "/*k*/", reviewJs: "//r", devices: [{ name: "fold-cover", width: 344, height: 882 }] });
  assert.match(html, /^<!DOCTYPE html>/);
  assert.doesNotMatch(html, /<link |src="http/);
  assert.match(html, /data-ac="AC-0\.1"/);
  assert.match(html, /"name":"fold-cover"/);
  assert.doesNotMatch(html, /title: Example page/); // header comment stripped
});
