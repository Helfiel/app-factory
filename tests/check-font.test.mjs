import { test } from "node:test";
import assert from "node:assert/strict";
import { inspectFont, NEEDED_CHARS } from "../template/tools/design/check-font.mjs";

// Builds a minimal sfnt with cmap (format 12), hhea, hmtx and GSUB (feature list only).
function buildFont({ chars, widths, features }) {
  const cps = [...chars].map((c) => c.codePointAt(0)).sort((a, b) => a - b);
  const u16 = (n) => [(n >> 8) & 255, n & 255];
  const u32 = (n) => [...u16(n >>> 16), ...u16(n & 0xffff)];
  const ascii = (s) => [...s].map((c) => c.charCodeAt(0));
  // glyph ids: 1..n in code point order; hmtx has n+1 metrics (gid 0 = .notdef)
  const groups = cps.flatMap((cp, i) => [...u32(cp), ...u32(cp), ...u32(i + 1)]);
  const sub = [...u16(12), ...u16(0), ...u32(16 + groups.length / 1), ...u32(0), ...u32(cps.length), ...groups];
  const cmap = [...u16(0), ...u16(1), ...u16(3), ...u16(10), ...u32(12), ...sub];
  const hhea = new Array(36).fill(0);
  hhea.splice(34, 2, ...u16(cps.length + 1));
  const hmtx = [...u32(0), ...cps.flatMap((cp) => [...u16(widths(String.fromCodePoint(cp))), ...u16(0)])];
  const flist = [...u16(features.length), ...features.flatMap((f, i) => [...ascii(f), ...u16(2 + 6 * features.length)])];
  const gsub = [...u16(1), ...u16(0), ...u16(10), ...u16(10), ...u16(0), ...flist];
  const entries = [["GSUB", gsub], ["cmap", cmap], ["hhea", hhea], ["hmtx", hmtx]];
  let offset = 12 + 16 * entries.length;
  const dir = [];
  const body = [];
  for (const [name, data] of entries) {
    dir.push(...ascii(name), ...u32(0), ...u32(offset), ...u32(data.length));
    body.push(...data);
    offset += data.length;
  }
  return new Uint8Array([...u32(0x00010000), ...u16(entries.length), ...u16(0), ...u16(0), ...u16(0), ...dir, ...body]);
}

const ALL = "0123456789" + NEEDED_CHARS;

test("proportional digits with a tnum feature and full Italian coverage", () => {
  const font = buildFont({ chars: ALL, widths: (c) => (/\d/.test(c) ? 500 + Number(c) * 10 : 600), features: ["kern", "tnum"] });
  assert.deepEqual(inspectFont(font), { tnumFeature: true, tabularByDefault: false, missingChars: [] });
});

test("digits tabular by default without a tnum feature", () => {
  const font = buildFont({ chars: ALL, widths: () => 560, features: ["kern"] });
  assert.deepEqual(inspectFont(font), { tnumFeature: false, tabularByDefault: true, missingChars: [] });
});

test("missing characters and missing tabular support are reported, not assumed", () => {
  const font = buildFont({ chars: "0123456789àè", widths: (c) => 400 + c.charCodeAt(0), features: [] });
  const r = inspectFont(font);
  assert.equal(r.tnumFeature, false);
  assert.equal(r.tabularByDefault, false);
  assert.ok(r.missingChars.includes("€") && r.missingChars.includes("ù") && !r.missingChars.includes("à"));
});

test("WOFF2 and garbage are rejected", () => {
  assert.throws(() => inspectFont(new Uint8Array([0x77, 0x4f, 0x46, 0x32, 0, 0, 0, 0, 0, 0, 0, 0])), /wOF2/);
  assert.throws(() => inspectFont(new Uint8Array(16)), /not a TrueType/);
});
