#!/usr/bin/env node
// Checks Google Fonts families for the project-setup typography step (D-028).
// Zero dependencies (Node 18+, uses fetch). Usage:
//   node tools/design/check-font.mjs "Space Grotesk" "IBM Plex Sans" [--json]
// Per family it reports: licence (from the google/fonts repository), tabular figures (the `tnum`
// OpenType feature, or digits that are tabular by default), coverage of the characters Italian
// copy needs (accents, euro sign, typographic quotes, en dash) and which weights the CSS API
// serves. Anything it cannot establish is reported as "unknown", never assumed.
const UA = "Mozilla/4.0"; // legacy UA makes the CSS API answer with a plain TTF, not WOFF2
export const NEEDED_CHARS = "àèéìòùÀÈÉÌÒÙ€’“”–";
const WEIGHTS = [400, 500, 600, 700];

const tag = (dv, o) => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));

/** Parses the tables this check needs from a TrueType/OpenType file. */
export function parseFont(buffer) {
  const dv = new DataView(buffer.buffer ? buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) : buffer);
  const sig = tag(dv, 0);
  if (sig === "wOFF" || sig === "wOF2") throw new Error(`${sig} is not supported; request a TTF`);
  if (!["\0\u0001\0\0", "OTTO", "true"].includes(sig)) throw new Error("not a TrueType/OpenType file");
  const tables = new Map();
  for (let i = 0, n = dv.getUint16(4); i < n; i++) {
    const r = 12 + 16 * i;
    tables.set(tag(dv, r), { offset: dv.getUint32(r + 8), length: dv.getUint32(r + 12) });
  }
  return { dv, tables };
}

/** OpenType feature tags declared in GSUB. */
export function gsubFeatures({ dv, tables }) {
  const t = tables.get("GSUB");
  if (!t) return new Set();
  const list = t.offset + dv.getUint16(t.offset + 6);
  const out = new Set();
  for (let i = 0, n = dv.getUint16(list); i < n; i++) out.add(tag(dv, list + 2 + 6 * i));
  return out;
}

/** Returns a function mapping a code point to a glyph id (0 when missing), from cmap formats 4 and 12. */
export function cmapLookup({ dv, tables }) {
  const t = tables.get("cmap");
  if (!t) return () => 0;
  const subs = [];
  for (let i = 0, n = dv.getUint16(t.offset + 2); i < n; i++) {
    const r = t.offset + 4 + 8 * i;
    subs.push({ platform: dv.getUint16(r), encoding: dv.getUint16(r + 2), offset: t.offset + dv.getUint32(r + 4) });
  }
  const rank = (s) => (s.platform === 3 && s.encoding === 10 ? 0 : s.platform === 0 && s.encoding >= 4 ? 1 : s.platform === 3 && s.encoding === 1 ? 2 : s.platform === 0 ? 3 : 9);
  const sub = subs.filter((s) => rank(s) < 9).sort((a, b) => rank(a) - rank(b))[0];
  if (!sub) return () => 0;
  const format = dv.getUint16(sub.offset);
  if (format === 12) {
    const n = dv.getUint32(sub.offset + 12);
    return (cp) => {
      for (let i = 0; i < n; i++) {
        const g = sub.offset + 16 + 12 * i;
        const start = dv.getUint32(g);
        if (cp >= start && cp <= dv.getUint32(g + 4)) return dv.getUint32(g + 8) + (cp - start);
      }
      return 0;
    };
  }
  if (format === 4) {
    const segs = dv.getUint16(sub.offset + 6) / 2;
    const ends = sub.offset + 14;
    const starts = ends + segs * 2 + 2;
    const deltas = starts + segs * 2;
    const ranges = deltas + segs * 2;
    return (cp) => {
      if (cp > 0xffff) return 0;
      for (let i = 0; i < segs; i++) {
        if (cp > dv.getUint16(ends + 2 * i)) continue;
        const start = dv.getUint16(starts + 2 * i);
        if (cp < start) return 0;
        const delta = dv.getInt16(deltas + 2 * i);
        const ro = dv.getUint16(ranges + 2 * i);
        if (ro === 0) return (cp + delta) & 0xffff;
        const g = dv.getUint16(ranges + 2 * i + ro + 2 * (cp - start));
        return g === 0 ? 0 : (g + delta) & 0xffff;
      }
      return 0;
    };
  }
  return () => 0;
}

/** Advance width of a glyph from hmtx. */
export function advance({ dv, tables }, gid) {
  const hhea = tables.get("hhea");
  const hmtx = tables.get("hmtx");
  if (!hhea || !hmtx) return null;
  const n = dv.getUint16(hhea.offset + 34);
  return dv.getUint16(hmtx.offset + 4 * Math.min(gid, n - 1));
}

/** Facts about one font file. */
export function inspectFont(buffer) {
  const font = parseFont(buffer);
  const features = gsubFeatures(font);
  const glyph = cmapLookup(font);
  const widths = [..."0123456789"].map((d) => advance(font, glyph(d.codePointAt(0))));
  const missing = [...NEEDED_CHARS].filter((c) => glyph(c.codePointAt(0)) === 0);
  return {
    tnumFeature: features.has("tnum"),
    tabularByDefault: widths.every((w) => w !== null) && new Set(widths).size === 1,
    missingChars: missing,
  };
}

const slug = (family) => family.toLowerCase().replace(/[^a-z0-9]/g, "");
const cssUrl = (family, weight) =>
  `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}${weight ? `:wght@${weight}` : ""}`;

async function licence(family) {
  for (const [dir, file, name] of [["ofl", "OFL.txt", "OFL-1.1"], ["apache", "LICENSE.txt", "Apache-2.0"], ["ufl", "LICENSE.txt", "UFL-1.0"]]) {
    const r = await fetch(`https://raw.githubusercontent.com/google/fonts/main/${dir}/${slug(family)}/${file}`, { method: "HEAD" }).catch(() => null);
    if (r?.ok) return name;
  }
  return "unknown";
}

export async function checkFamily(family) {
  const css = await fetch(cssUrl(family), { headers: { "User-Agent": UA } }).catch(() => null);
  if (!css?.ok) return { family, onGoogleFonts: false };
  const url = (await css.text()).match(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/)?.[1];
  const result = { family, onGoogleFonts: true, licence: await licence(family) };
  const weights = [];
  for (const w of WEIGHTS) {
    const r = await fetch(cssUrl(family, w), { headers: { "User-Agent": UA } }).catch(() => null);
    if (r?.ok) weights.push(w);
  }
  result.weights = weights;
  try {
    const file = await fetch(url, { headers: { "User-Agent": UA } });
    Object.assign(result, inspectFont(new Uint8Array(await file.arrayBuffer())));
  } catch (e) {
    result.error = e.message;
  }
  return result;
}

function row(r) {
  if (!r.onGoogleFonts) return `${r.family}: not found on Google Fonts (check the foundry page, licence and tabular figures by hand)`;
  const tab = r.error ? `unknown (${r.error})` : r.tabularByDefault ? "default" : r.tnumFeature ? "tnum feature" : "NONE";
  const chars = r.error ? "unknown" : r.missingChars.length ? `missing ${r.missingChars.join(" ")}` : "ok";
  return `${r.family}: licence ${r.licence}; tabular figures ${tab}; Italian chars ${chars}; weights served ${r.weights.join("/") || "none of 400/500/600/700"}`;
}

async function main() {
  const args = process.argv.slice(2);
  const families = args.filter((a) => !a.startsWith("--"));
  if (!families.length) {
    console.error('Usage: node tools/design/check-font.mjs "Family Name" [...] [--json]');
    process.exit(1);
  }
  const results = [];
  for (const f of families) results.push(await checkFamily(f));
  console.log(args.includes("--json") ? JSON.stringify(results, null, 2) : results.map(row).join("\n"));
}

if (process.argv[1]?.endsWith("check-font.mjs")) main();
