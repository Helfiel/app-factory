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
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

export const STATUSES = ["proposed", "ready", "in-progress", "done", "parked", "cancelled"];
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

const normalizeAc = (id) => id.replace(/^AC-0*(\d+)\./, "AC-$1.");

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

export function render(epics) {
  const live = epics.filter((e) => e.fm.status !== "cancelled");
  const byOrder = [...live].sort((a, b) => (a.fm.order ?? 0) - (b.fm.order ?? 0) || a.fm.id.localeCompare(b.fm.id, "en", { numeric: true }));
  const lines = [BEGIN, "", "## Dependency graph", "", "```mermaid", "graph LR"];
  for (const e of live) lines.push(`  ${e.fm.id}["${e.fm.id} ${e.fm.title.replace(/"/g, "'")} · ${e.fm.status}"]`);
  for (const e of live) for (const d of e.fm.depends_on ?? []) lines.push(`  ${d} --> ${e.fm.id}`);
  lines.push("```", "", "## Work order", "", "| Order | Epic | Phase | Status | Depends on | ACs |", "|---|---|---|---|---|---|");
  for (const e of byOrder) {
    const acs = e.criteria.filter((a) => !a.withdrawn).length;
    lines.push(`| ${e.fm.order ?? ""} | [${e.fm.id} ${e.fm.title}](epics/${e.file}) | ${e.fm.phase ?? ""} | ${e.fm.status} | ${(e.fm.depends_on ?? []).join(", ")} | ${acs} |`);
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
  return `# Roadmap\n\nGenerated from the front matter of \`docs/epics/E*.md\`; edit the epics, then run\n\`node tools/roadmap/build-roadmap.mjs\`. Text outside the generated block is kept.\n\n${generated}\n`;
}

function main() {
  const check = process.argv.includes("--check");
  const epics = loadEpics(join(ROOT, "docs", "epics"));
  const errors = validate(epics);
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
  const next = merge(existing, render(epics));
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
