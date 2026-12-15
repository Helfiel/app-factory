#!/usr/bin/env node
// PreToolUse hook: blocks edits (and reads, D-033) of files that must never be changed by the agent.
// Cross-platform (Node only). Exit code 2 blocks the tool call and shows stderr to Claude.
// Per-repo extra patterns: `.claude/protected-paths.json` -> { "patterns": ["data/raw/**"] }.
import { readFileSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

const DEFAULT_PATTERNS = [
  ".env",
  ".env.*",
  "**/.env",
  "**/.env.*",
  "**/*.pem",
  "**/*.key",
  "**/*.p12",
  "**/*.pfx",
  "**/id_rsa",
  "**/id_ed25519",
  "**/.netrc",
  "**/credentials.json",
];
const ALLOWED = ["**/.env.example", ".env.example", "**/*.env.example", "**/.env.example.*", ".env.example.*"];

function globToRegExp(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        re += glob[i + 2] === "/" ? "(?:.*/)?" : ".*";
        i += glob[i + 2] === "/" ? 2 : 1;
      } else re += "[^/]*";
    } else if (".+^${}()|[]\\".includes(c)) re += "\\" + c;
    else re += c;
  }
  return new RegExp("^" + re + "$");
}

export function isProtected(relPath, extra = []) {
  const p = relPath.split(sep).join("/");
  if (ALLOWED.some((g) => globToRegExp(g).test(p))) return false;
  return [...DEFAULT_PATTERNS, ...extra].some((g) => globToRegExp(g).test(p));
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    process.exit(0); // malformed payload: do not block, nothing to check
  }
  const file = input?.tool_input?.file_path ?? input?.tool_input?.notebook_path;
  if (!file) process.exit(0);
  const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();
  const rel = relative(root, file);
  // Reads only honour the built-in secret patterns: per-repo extras (raw data, migrations) are
  // write-protection and must stay readable.
  const isRead = input?.tool_name === "Read";
  let extra = [];
  const cfg = join(root, ".claude", "protected-paths.json");
  if (!isRead && existsSync(cfg)) {
    try {
      extra = JSON.parse(readFileSync(cfg, "utf8")).patterns ?? [];
    } catch (e) {
      process.stderr.write(`af-harness: cannot parse ${cfg}: ${e.message}\n`);
      process.exit(2); // fail closed: a broken protection config must be fixed, not ignored
    }
  }
  if (isProtected(rel, extra)) {
    process.stderr.write(
      `af-harness: "${rel}" is a protected path (secrets, raw data or applied migrations). ` +
        `Do not edit it. If the change is truly needed, ask the owner to do it.\n`,
    );
    process.exit(2);
  }
  process.exit(0);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("protect-files.mjs")) main();
