#!/usr/bin/env node
// Checks the decision log and its ADRs (D-017). Zero dependencies (managed by app-factory).
// Usage: node tools/decisions/check-decisions.mjs   (run from the repo root; exit 1 on errors)
// Rules: docs/decisions.md is the single entry point. Every entry `## [D-NNN] title` has a
// unique, ascending id and a Status. An entry may link one ADR, docs/adr/D-NNN-<slug>.md; every
// ADR file must have its log entry, link back from it, carry the same id in its title and the
// same status.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

export const STATUSES = ["proposed", "accepted", "superseded", "withdrawn"];
const ADR_FILE = /^D-(\d{3,})-[a-z0-9-]+\.md$/;

const status = (text) => text.match(/\*\*Status:\*\*\s*([^·\n]+)/)?.[1].trim() ?? null;

/** Entries of docs/decisions.md: { id, title, status, adr, line }. */
export function parseLog(text) {
  const entries = [];
  // HTML comments hold the entry-format example of the template: never real entries.
  const parts = text.replace(/<!--[\s\S]*?-->/g, "").split(/^(?=## \[D-)/m);
  for (const part of parts) {
    const h = part.match(/^## \[D-(\d+)\]\s*(.*)$/m);
    if (!h) continue;
    const adr = part.match(/\]\(([^)]*adr\/D-\d+-[^)]*\.md)\)/)?.[1] ?? null;
    entries.push({ id: `D-${h[1]}`, num: Number(h[1]), title: h[2].trim(), status: status(part), adr: adr && adr.split("/").pop() });
  }
  return entries;
}

/** ADR files: { file, id, titleId, status }. Other names are reported as invalid. */
export function parseAdrs(files) {
  return files.map(({ name, text }) => {
    const m = name.match(ADR_FILE);
    return { file: name, id: m ? `D-${m[1]}` : null, titleId: text.match(/^# \[(D-\d+)\]/m)?.[1] ?? null, status: status(text) };
  });
}

export function check(entries, adrs) {
  const errors = [];
  const ids = new Map();
  let prev = 0;
  for (const e of entries) {
    if (ids.has(e.id)) errors.push(`decisions.md: duplicate ${e.id}`);
    else if (e.num <= prev) errors.push(`decisions.md: ${e.id} is out of order (after D-${String(prev).padStart(3, "0")})`);
    ids.set(e.id, e);
    prev = Math.max(prev, e.num);
    if (!e.status) errors.push(`decisions.md: ${e.id} has no **Status:**`);
    else {
      const word = e.status.split(/\s/)[0].toLowerCase();
      if (!STATUSES.includes(word)) errors.push(`decisions.md: ${e.id} status "${e.status}" not in ${STATUSES.join(", ")}`);
      const by = e.status.match(/superseded by (D-\d+)/i)?.[1];
      if (word === "superseded" && !by) errors.push(`decisions.md: ${e.id} is superseded but names no D-NNN`);
    }
  }
  for (const e of entries) {
    const by = e.status?.match(/superseded by (D-\d+)/i)?.[1];
    if (by && !ids.has(by)) errors.push(`decisions.md: ${e.id} is superseded by unknown ${by}`);
    if (e.adr && !adrs.some((a) => a.file === e.adr)) errors.push(`decisions.md: ${e.id} links docs/adr/${e.adr}, which does not exist`);
    if (e.adr && !e.adr.startsWith(e.id + "-")) errors.push(`decisions.md: ${e.id} links an ADR of another decision (${e.adr})`);
  }
  for (const a of adrs) {
    if (!a.id) {
      errors.push(`docs/adr/${a.file}: name must be D-NNN-<slug>.md`);
      continue;
    }
    const e = ids.get(a.id);
    if (!e) errors.push(`docs/adr/${a.file}: no ${a.id} entry in decisions.md`);
    else if (e.adr !== a.file) errors.push(`docs/adr/${a.file}: the ${a.id} entry in decisions.md does not link it`);
    if (a.titleId !== a.id) errors.push(`docs/adr/${a.file}: title must start with "# [${a.id}]"`);
    if (e && a.status && e.status && a.status !== e.status) errors.push(`docs/adr/${a.file}: status "${a.status}" differs from decisions.md "${e.status}"`);
  }
  return errors;
}

function main() {
  const root = process.cwd();
  const log = join(root, "docs", "decisions.md");
  if (!existsSync(log)) {
    console.log("No docs/decisions.md yet: nothing to check.");
    return;
  }
  const dir = join(root, "docs", "adr");
  const files = existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith(".md") && !f.startsWith("_") && f !== "README.md").map((name) => ({ name, text: readFileSync(join(dir, name), "utf8") }))
    : [];
  const entries = parseLog(readFileSync(log, "utf8"));
  const errors = check(entries, parseAdrs(files));
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  console.log(`Decision log valid: ${entries.length} entries, ${files.length} ADRs.`);
}

if (process.argv[1]?.endsWith("check-decisions.mjs")) main();
