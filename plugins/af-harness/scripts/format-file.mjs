#!/usr/bin/env node
// PostToolUse hook on Write/Edit: run the repo's own Prettier on the edited file, if the repo
// has Prettier installed. Never installs anything; silent when not applicable.
import { readFileSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { spawnSync } from "node:child_process";

const EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json", ".css", ".md", ".yml", ".yaml"]);

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}
const file = input?.tool_input?.file_path;
const root = process.env.CLAUDE_PROJECT_DIR ?? input?.cwd;
if (!file || !root || !EXT.has(extname(file)) || !existsSync(file)) process.exit(0);
const bin = join(root, "node_modules", "prettier", "bin", "prettier.cjs");
if (!existsSync(bin)) process.exit(0);
const r = spawnSync(process.execPath, [bin, "--write", "--ignore-unknown", file], { cwd: root, encoding: "utf8" });
if (r.status !== 0) {
  process.stderr.write(`af-harness: prettier failed on ${file}:\n${(r.stderr || r.stdout).slice(-2000)}\n`);
  process.exit(2); // feedback to Claude: the file does not parse or format
}
process.exit(0);
