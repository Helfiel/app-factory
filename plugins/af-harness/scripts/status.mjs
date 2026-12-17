#!/usr/bin/env node
// Harness self-check (D-029). Answers: which af-harness version is loaded, is it the latest, does
// this repo carry the managed rules, is project setup finished, do the docs checks pass.
//   node status.mjs            full report (network check, runs the docs checks)
//   node status.mjs --brief    SessionStart hook: one line (plus a visible warning when something
//                              is wrong); local facts only, the latest-version check comes from a
//                              12-hour cache and is refreshed with a short timeout
//   node status.mjs --json     facts as JSON
// Zero dependencies. The latest version is read with `gh` (the factory repository is private);
// when `gh` is missing or unauthenticated the check is reported as unknown, never as ok.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

export const FACTORY_REPO = "Helfiel/app-factory";
export const EXPECTED_RULES = ["00-core.md", "05-project-setup.md", "10-ui.md", "20-planning.md", "30-security.md"];
const CACHE_TTL_MS = 12 * 3600 * 1000;

export function compareVersions(a, b) {
  const pa = String(a).split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d < 0 ? -1 : 1;
  }
  return 0;
}

/** `status:` from YAML front matter, or from a JSON document's top-level "status". */
export function readStatus(text) {
  if (text == null) return null;
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (fm) return fm[1].match(/^status:\s*(\S+)/m)?.[1] ?? null;
  try {
    return JSON.parse(text).status ?? null;
  } catch {
    return null;
  }
}

export function parseCopierAnswers(text) {
  if (!text) return null;
  const get = (k) => text.match(new RegExp(`^${k}:\\s*(.+)$`, "m"))?.[1].trim().replace(/^["']|["']$/g, "") ?? null;
  return { commit: get("_commit"), src: get("_src_path"), database: get("database") };
}

/** Pure: facts in, report lines and warnings out. */
export function summarize(f) {
  const warnings = [];
  const lines = [];
  lines.push(`af-harness ${f.version ?? "unknown"} loaded`);
  if (f.latest?.version) {
    const c = f.version ? compareVersions(f.version, f.latest.version) : -1;
    if (c < 0) {
      warnings.push(`plugin outdated: loaded ${f.version}, ${FACTORY_REPO} main has ${f.latest.version}. /reload-plugins only helps when the local copy is already newer. The claude.ai snapshot is stale. To update on claude.ai: Customize > Plugins > open the Helfiel/app-factory MARKETPLACE and select "Check for updates" (updating only the plugin is not enough), then start a new session; if still outdated, remove the marketplace and add it again. VS Code: \`claude plugin marketplace update helfiel-app-factory\` then \`claude plugin update af-harness@helfiel-app-factory\`. Procedure: docs/operations/plugin-updates.md in ${FACTORY_REPO}.`);
    } else if (c > 0) lines.push(`ahead of main (${f.latest.version}): a local or unpublished copy`);
    else lines.push("up to date with main");
  } else {
    lines.push("latest version unknown (no gh access or offline)");
  }
  if (!f.hasRulesDir) {
    lines.push("repo layer: not adopted (no .claude/rules/00-core.md): plugin skills and hooks only");
  } else {
    const missing = EXPECTED_RULES.filter((r) => !f.rules.includes(r));
    if (missing.length) warnings.push(`managed rules missing: ${missing.join(", ")}. Run \`copier update\` (or the adoption prompt for non-Copier repos).`);
    if (f.rulesVersion == null) warnings.push("rules have no .claude/rules/.af-version marker: re-adopt them (docs/adopt-harness-prompt.md).");
    else if (f.latest?.rulesVersion && Number(f.rulesVersion) < Number(f.latest.rulesVersion)) warnings.push(`repo rules are outdated (${f.rulesVersion}, main has ${f.latest.rulesVersion}): run \`copier update\` or the adoption prompt again.`);
    if (f.copier?.commit) lines.push(`template ${f.copier.commit}${f.templateMoved ? " (main has moved: run `copier update --pretend` to see changes)" : ""}`);
    else warnings.push("no .copier-answers.yml: the repo cannot receive template updates");
  }
  const drafts = Object.entries(f.docs).filter(([, s]) => s === "draft").map(([k]) => k);
  if (drafts.length) warnings.push(`project setup unfinished (draft: ${drafts.join(", ")}): run /af-harness:project-setup before feature work.`);
  for (const c of f.checks ?? []) lines.push(`${c.name}: ${c.ok ? "ok" : "FAILED"}${c.ok ? "" : `\n${c.output}`}`);
  for (const c of f.checks ?? []) if (!c.ok) warnings.push(`${c.name} failed`);
  return { lines, warnings };
}

function gh(args, timeout) {
  const r = spawnSync("gh", args, { encoding: "utf8", timeout });
  return r.status === 0 ? r.stdout.trim() : null;
}

function latestFromFactory(timeout) {
  const raw = gh(["api", `repos/${FACTORY_REPO}/contents/plugins/af-harness/.claude-plugin/plugin.json`, "-q", ".content"], timeout);
  if (!raw) return null;
  try {
    const version = JSON.parse(Buffer.from(raw, "base64").toString("utf8")).version;
    const sha = gh(["api", `repos/${FACTORY_REPO}/commits/main`, "-q", ".sha"], timeout);
    const rv = gh(["api", `repos/${FACTORY_REPO}/contents/template/.claude/rules/.af-version`, "-q", ".content"], timeout);
    const rulesVersion = rv ? Buffer.from(rv, "base64").toString("utf8").trim() : null;
    return { version, sha, rulesVersion, checkedAt: Date.now() };
  } catch {
    return null;
  }
}

function runCheck(root, name, script, args = []) {
  if (!existsSync(join(root, script))) return null;
  const r = spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: "utf8", timeout: 60000 });
  return { name, ok: r.status === 0, output: ((r.stdout ?? "") + (r.stderr ?? "")).trim().slice(-600) };
}

export function gather({ brief }) {
  const pluginRoot = process.env.CLAUDE_PLUGIN_ROOT ?? join(dirname(fileURLToPath(import.meta.url)), "..");
  const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : null);
  let version = null;
  try {
    version = JSON.parse(readFileSync(join(pluginRoot, ".claude-plugin", "plugin.json"), "utf8")).version;
  } catch {}
  const dataDir = process.env.CLAUDE_PLUGIN_DATA ?? join(root, ".claude", ".af-harness");
  const cacheFile = join(dataDir, "latest.json");
  let latest = null;
  if (brief && existsSync(cacheFile)) {
    try {
      const c = JSON.parse(readFileSync(cacheFile, "utf8"));
      if (Date.now() - c.checkedAt < CACHE_TTL_MS) latest = c;
    } catch {}
  }
  if (!latest) {
    latest = latestFromFactory(brief ? 2500 : 10000);
    if (latest) {
      try {
        mkdirSync(dataDir, { recursive: true });
        writeFileSync(cacheFile, JSON.stringify(latest));
      } catch {}
    }
  }
  const rulesDir = join(root, ".claude", "rules");
  const rules = existsSync(rulesDir) ? readdirSync(rulesDir).filter((f) => f.endsWith(".md")) : [];
  const copier = parseCopierAnswers(read(".copier-answers.yml"));
  const docs = {};
  for (const [k, p] of [["brief", "docs/product/brief.md"], ["brand", "docs/design/brand.json"], ["story-map", "docs/product/story-map.md"], ["project-instructions", "docs/product/claude-project-instructions.md"], ["deployment", "docs/operations/deployment.md"]]) {
    const s = readStatus(read(p));
    if (s) docs[k] = s;
  }
  const facts = {
    version,
    latest,
    hasRulesDir: rules.includes("00-core.md"),
    rulesVersion: read(".claude/rules/.af-version")?.trim() ?? null,
    rules,
    copier,
    templateMoved: Boolean(copier?.commit && latest?.sha && !latest.sha.startsWith(copier.commit)),
    docs,
    checks: [],
  };
  if (!brief) {
    for (const c of [runCheck(root, "decision log", "tools/decisions/check-decisions.mjs"), runCheck(root, "roadmap", "tools/roadmap/build-roadmap.mjs", ["--check"])]) if (c) facts.checks.push(c);
  }
  return facts;
}

function main() {
  const brief = process.argv.includes("--brief");
  if (brief && !process.stdin.isTTY) {
    try {
      process.stdin.resume();
      readFileSync(0); // drain the hook input; its content is not needed
    } catch {}
  }
  const facts = gather({ brief });
  if (process.argv.includes("--json")) return console.log(JSON.stringify(facts, null, 2));
  const { lines, warnings } = summarize(facts);
  if (!brief) {
    console.log([...lines, ...warnings.map((w) => `⚠ ${w}`)].join("\n"));
    return;
  }
  const line = `${warnings.length ? "⚠ " : ""}${lines.join("; ")}${warnings.length ? ` | ${warnings.join(" | ")}` : ""}`;
  // Healthy: shown to the owner only (no context tokens). Warnings: also injected for Claude.
  const out = { systemMessage: line };
  if (warnings.length) out.hookSpecificOutput = { hookEventName: "SessionStart", additionalContext: `${line}\nTell the owner about this warning in your first reply, in one or two lines, in Italian.` };
  console.log(JSON.stringify(out));
}

if (process.argv[1]?.endsWith("status.mjs")) main();
