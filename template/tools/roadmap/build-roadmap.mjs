#!/usr/bin/env node
// Generates docs/ROADMAP.md from the front matter of docs/epics/E*.md and checks
// acceptance-criteria traceability. Zero dependencies (managed by app-factory).
// Usage:
//   node tools/roadmap/build-roadmap.mjs            write docs/ROADMAP.md
//   node tools/roadmap/build-roadmap.mjs --check    fail if out of date, invalid or untraced
// Traceability: every AC id of an epic in status in-progress or done must appear in at
// least one test file (names containing .test. or .spec.) unless the AC is tagged [manual]
// or marked withdrawn. Mockup alignment: an AC citing mockups/<page>.html needs an element
// with data-ac="<id>" in docs/design/mockups/src/<page>.html, and every data-ac must name a live AC.
// Story map (D-016): when docs/product/story-map.md declares journeys and releases, every live
// epic must name a known `journey` and `release`; epics exist only in Now/Next releases (Later
// items have no number yet); ready/in-progress epics belong to the single Now release; and the
// roadmap opens with the journeys x releases matrix.
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

export const STATUSES = ["proposed", "ready", "in-progress", "done", "parked", "cancelled"];
export const HORIZONS = ["done", "now", "next", "later"];
export const CROSS_CUTTING = "cross-cutting";
const ROOT = process.cwd();
const BEGIN = "<!-- BEGIN GENERATED ROADMAP -->";
const END = "<!-- END GENERATED ROADMAP -->";

export function parseFrontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith("[") && v.endsWith("]")) {
      v = v.slice(1, -1).split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    } else if (/^-?\d+$/.test(v)) v = Number(v);
    else v = v.replace(/^["']|["']$/g, "");
    out[kv[1]] = v;
  }
  return out;
}

export function extractCriteria(text) {
  const acs = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/\*\*(AC-\d+\.\d+)\*\*(.*)$/);
    if (!m) continue;
    const mockups = [...m[2].matchAll(/mockups\/([\w.-]+?\.html)/g)].map((x) => x[1]);
    acs.push({ id: m[1], manual: /\[manual\]/i.test(m[2]), withdrawn: /withdrawn/i.test(m[2]), mockups });
  }
  return acs;
}

/** Map of mockup file name -> Set of AC ids found in data-ac attributes. */
export function loadMockupAcs(dir) {
  const map = new Map();
  if (!existsSync(dir)) return map;
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".html") || f.startsWith("_")) continue;
    const ids = new Set();
    for (const m of readFileSync(join(dir, f), "utf8").matchAll(/data-ac="([^"]+)"/g)) {
      for (const id of m[1].split(/\s+/)) if (id) ids.add(id);
    }
    map.set(f, ids);
  }
  return map;
}

/** Two-way mockup/AC alignment: cited mockups must carry the AC; data-ac must name a live AC. */
export function mockupAlignment(epics, mockupAcs) {
  const errors = [];
  const live = new Set();
  for (const e of epics) {
    if (e.fm.status === "cancelled") continue;
    for (const ac of e.criteria) {
      if (ac.withdrawn) continue;
      live.add(normalizeAc(ac.id));
      for (const file of ac.mockups ?? []) {
        if (!mockupAcs.has(file)) errors.push(`${e.fm.id} ${ac.id}: cites mockups/${file}, which does not exist`);
        else if (![...mockupAcs.get(file)].some((x) => normalizeAc(x) === normalizeAc(ac.id))) {
          errors.push(`${e.fm.id} ${ac.id}: mockups/${file} has no element with data-ac="${ac.id}"`);
        }
      }
    }
  }
  for (const [file, ids] of mockupAcs) {
    for (const id of ids) if (!live.has(normalizeAc(id))) errors.push(`mockups/${file}: data-ac="${id}" matches no live acceptance criterion`);
  }
  return errors;
}

const ord = (e) => e.fm.order ?? Number.MAX_SAFE_INTEGER; // unordered epics sort last
const normalizeAc = (id) => id.replace(/^AC-0*(\d+)\./, "AC-$1.");

/** Rows of the first markdown table after "## <heading>", keyed by the header's first word, lower case. */
export function parseTable(text, heading) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => new RegExp(`^##\\s+${heading}\\b`, "i").test(l.trim()));
  if (start < 0) return [];
  const cells = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const rows = [];
  let header = null;
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i].trim();
    if (/^#{1,2}\s/.test(l)) break;
    if (!l.startsWith("|")) {
      if (header) break;
      continue;
    }
    if (!header) header = cells(l).map((h) => h.toLowerCase().split(/[\s(]/)[0]);
    else if (!/^\|?\s*:?-+/.test(l)) {
      const c = cells(l);
      rows.push(Object.fromEntries(header.map((h, j) => [h, (c[j] ?? "").replace(/`/g, "")])));
    }
  }
  return rows.filter((r) => r.id && !/^<.*>$/.test(r.id));
}

/** Journeys and releases from docs/product/story-map.md, or null when it declares none. */
export function parseStoryMap(text) {
  text = text.replace(/<!--[\s\S]*?-->/g, ""); // example tables inside comments are ignored
  const journeys = parseTable(text, "Journeys").map((r) => ({ id: r.id, name: r.journey ?? "", mockup: r.mockup ?? "" }));
  const releases = parseTable(text, "Releases").map((r) => ({ id: r.id, name: r.name ?? "", horizon: (r.horizon ?? "").toLowerCase() }));
  return journeys.length || releases.length ? { journeys, releases } : null;
}

export function validateStoryMap(map, epics) {
  const errors = [];
  const check = (rows, re, kind) => {
    const seen = new Set();
    for (const r of rows) {
      if (!re.test(r.id)) errors.push(`story-map: ${kind} id "${r.id}" must match ${re}`);
      if (seen.has(r.id)) errors.push(`story-map: duplicate ${kind} ${r.id}`);
      seen.add(r.id);
    }
  };
  check(map.journeys, /^J\d+$/, "journey");
  check(map.releases, /^R\d+$/, "release");
  for (const r of map.releases) if (!HORIZONS.includes(r.horizon)) errors.push(`story-map: release ${r.id} horizon "${r.horizon}" not in ${HORIZONS.join(", ")}`);
  const now = map.releases.filter((r) => r.horizon === "now");
  if (now.length > 1) errors.push(`story-map: only one release can be "now" (found ${now.map((r) => r.id).join(", ")})`);
  const journeys = new Set([...map.journeys.map((j) => j.id), CROSS_CUTTING]);
  const releases = new Map(map.releases.map((r) => [r.id, r]));
  for (const e of epics) {
    const { id, status, journey, release } = e.fm;
    if (status === "cancelled") continue;
    if (!journeys.has(journey)) errors.push(`${e.file}: journey "${journey ?? ""}" is not a journey of the story map (or "${CROSS_CUTTING}")`);
    const r = releases.get(release);
    if (!r) {
      errors.push(`${e.file}: release "${release ?? ""}" is not a release of the story map`);
      continue;
    }
    if (status === "parked") continue;
    if (r.horizon === "later") errors.push(`${e.file}: ${release} is "later"; Later items stay in the story map without an epic number`);
    if (["ready", "in-progress"].includes(status) && r.horizon !== "now") errors.push(`${e.file}: ${id} is ${status} but ${release} is not the "now" release`);
    if (r.horizon === "done" && status !== "done") errors.push(`${e.file}: ${release} is done but ${id} is ${status}`);
  }
  return errors;
}

export function renderMatrix(map, epics) {
  const live = epics.filter((e) => e.fm.status !== "cancelled");
  const cols = [...map.journeys];
  if (live.some((e) => e.fm.journey === CROSS_CUTTING)) cols.push({ id: CROSS_CUTTING, name: "Cross-cutting" });
  const lines = ["## Story map", "", `| Release | Horizon | ${cols.map((j) => (j.id === CROSS_CUTTING ? j.name : `${j.id} ${j.name}`)).join(" | ")} |`, `|---|---|${cols.map(() => "---|").join("")}`];
  for (const r of map.releases) {
    const cell = (j) => live
      .filter((e) => e.fm.release === r.id && e.fm.journey === j.id)
      .sort((a, b) => ord(a) - ord(b))
      .map((e) => `[${e.fm.id}](epics/${e.file}) ${e.fm.status}`)
      .join("<br>");
    lines.push(`| ${r.id} ${r.name} | ${r.horizon} | ${cols.map(cell).join(" | ")} |`);
  }
  return lines;
}

export function loadEpics(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /^E\d+.*\.md$/.test(f))
    .map((f) => {
      const text = readFileSync(join(dir, f), "utf8");
      return { file: f, fm: parseFrontMatter(text) ?? {}, criteria: extractCriteria(text) };
    });
}

export function validate(epics) {
  const errors = [];
  const ids = new Map();
  for (const e of epics) {
    const { id, status, title } = e.fm;
    if (!id || !/^E\d+$/.test(id)) errors.push(`${e.file}: missing or invalid id`);
    if (!title) errors.push(`${e.file}: missing title`);
    if (!STATUSES.includes(status)) errors.push(`${e.file}: status "${status}" not in ${STATUSES.join(", ")}`);
    if (id && !e.file.startsWith(id + "-") && e.file !== id + ".md") errors.push(`${e.file}: file name must start with ${id}`);
    if (ids.has(id)) errors.push(`${e.file}: duplicate id ${id} (also ${ids.get(id)})`);
    ids.set(id, e.file);
    const num = id ? Number(id.slice(1)) : NaN; // E01 owns AC-1.x (leading zeros ignored)
    const seen = new Set();
    for (const ac of e.criteria) {
      if (Number(ac.id.slice(3).split(".")[0]) !== num) errors.push(`${e.file}: ${ac.id} does not belong to ${id}`);
      if (seen.has(ac.id)) errors.push(`${e.file}: duplicate ${ac.id}`);
      seen.add(ac.id);
    }
  }
  for (const e of epics) {
    for (const d of e.fm.depends_on ?? []) if (!ids.has(d)) errors.push(`${e.file}: depends on unknown ${d}`);
  }
  return errors;
}

function listTestFiles(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) listTestFiles(p, acc);
    else if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(name)) acc.push(p);
  }
  return acc;
}

export function untraced(epics, testText) {
  const missing = [];
  for (const e of epics) {
    if (!["in-progress", "done"].includes(e.fm.status)) continue;
    for (const ac of e.criteria) {
      if (ac.manual || ac.withdrawn) continue;
      if (!new RegExp(`\\b${ac.id.replace(".", "\\.")}\\b`).test(testText)) missing.push(`${e.fm.id} ${ac.id}`);
    }
  }
  return missing;
}

export function render(epics, map = null) {
  const live = epics.filter((e) => e.fm.status !== "cancelled");
  const rel = new Map((map?.releases ?? []).map((r, i) => [r.id, i]));
  const byOrder = [...live].sort((a, b) =>
    (rel.get(a.fm.release) ?? 0) - (rel.get(b.fm.release) ?? 0) || ord(a) - ord(b) || a.fm.id.localeCompare(b.fm.id, "en", { numeric: true }));
  const lines = [BEGIN, ""];
  if (map) lines.push(...renderMatrix(map, epics), "");
  lines.push("## Dependency graph", "", "```mermaid", "graph LR");
  for (const e of live) lines.push(`  ${e.fm.id}["${e.fm.id} ${e.fm.title.replace(/"/g, "'")} · ${e.fm.status}"]`);
  for (const e of live) for (const d of e.fm.depends_on ?? []) lines.push(`  ${d} --> ${e.fm.id}`);
  lines.push("```", "", "## Work order", "");
  if (map) {
    lines.push("| Release | Order | Epic | Journey | Status | Depends on | ACs |", "|---|---|---|---|---|---|---|");
    for (const e of byOrder) {
      const acs = e.criteria.filter((a) => !a.withdrawn).length;
      lines.push(`| ${e.fm.release ?? ""} | ${e.fm.order ?? ""} | [${e.fm.id} ${e.fm.title}](epics/${e.file}) | ${e.fm.journey ?? ""} | ${e.fm.status} | ${(e.fm.depends_on ?? []).join(", ")} | ${acs} |`);
    }
  } else {
    lines.push("| Order | Epic | Phase | Status | Depends on | ACs |", "|---|---|---|---|---|---|");
    for (const e of byOrder) {
      const acs = e.criteria.filter((a) => !a.withdrawn).length;
      lines.push(`| ${e.fm.order ?? ""} | [${e.fm.id} ${e.fm.title}](epics/${e.file}) | ${e.fm.phase ?? ""} | ${e.fm.status} | ${(e.fm.depends_on ?? []).join(", ")} | ${acs} |`);
    }
  }
  const cancelled = epics.filter((e) => e.fm.status === "cancelled");
  if (cancelled.length) lines.push("", `Cancelled (numbers retired): ${cancelled.map((e) => e.fm.id).join(", ")}`);
  lines.push("", END);
  return lines.join("\n");
}

export function merge(existing, generated) {
  if (existing && existing.includes(BEGIN) && existing.includes(END)) {
    return existing.slice(0, existing.indexOf(BEGIN)) + generated + existing.slice(existing.indexOf(END) + END.length);
  }
  return `# Roadmap\n\nGenerated from \`docs/product/story-map.md\` and the front matter of \`docs/epics/E*.md\`; edit those, then run\n\`node tools/roadmap/build-roadmap.mjs\`. Text outside the generated block is kept.\n\n${generated}\n`;
}

function main() {
  const check = process.argv.includes("--check");
  const epics = loadEpics(join(ROOT, "docs", "epics"));
  const errors = validate(epics);
  const mapFile = join(ROOT, "docs", "product", "story-map.md");
  const map = existsSync(mapFile) ? parseStoryMap(readFileSync(mapFile, "utf8")) : null;
  if (map) errors.push(...validateStoryMap(map, epics));
  const tests = listTestFiles(ROOT).map((f) => readFileSync(f, "utf8")).join("\n");
  errors.push(...mockupAlignment(epics, loadMockupAcs(join(ROOT, "docs", "design", "mockups", "src"))));
  const missing = untraced(epics, tests);
  if (missing.length) errors.push(`Acceptance criteria without a test mentioning their id:\n  - ${missing.join("\n  - ")}`);
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  const out = join(ROOT, "docs", "ROADMAP.md");
  const existing = existsSync(out) ? readFileSync(out, "utf8") : "";
  const next = merge(existing, render(epics, map));
  if (check) {
    if (existing !== next) {
      console.error("docs/ROADMAP.md is out of date: run node tools/roadmap/build-roadmap.mjs");
      process.exit(1);
    }
    console.log(`Roadmap up to date; ${epics.length} epics valid and traced.`);
    return;
  }
  writeFileSync(out, next);
  console.log(`Wrote docs/ROADMAP.md (${epics.length} epics).`);
}

if (process.argv[1]?.endsWith("build-roadmap.mjs")) main();
