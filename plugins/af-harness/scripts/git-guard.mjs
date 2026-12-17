#!/usr/bin/env node
// PreToolUse hook on Bash: deny history-destroying git commands, ask before branch creation
// and destructive resets/DB statements. Cross-platform (Node only).
import { readFileSync } from "node:fs";
import { approvalLevel } from "./approvals.mjs";

const DENY = [
  { re: /\bgit\s+push\b[^\n;&|]*\s(--force(?!-with-lease)\b|-f\b)/, why: "force push rewrites shared history" },
  { re: /\bgit\s+push\b[^\n;&|]*\s--force-with-lease\b/, why: "force push rewrites shared history" },
];
// D-033: never read a real env file into the conversation (.env.example stays readable).
const ENV_READ = /\b(cat|head|tail|less|more|bat|type|grep|rg|sed|awk|source|Get-Content|gc|printenv)\b[^\n;&|]*(?:^|[\s/\\"'=])\.env(?:\.(?!example\b)[\w.-]+)?(?=[\s"';&|]|$)/;
// `strictOnly` entries ask only at approvals level "strict" (D-041); the others are irreversible and always ask.
const ASK = [
  { strictOnly: true, re: /\bgit\s+(checkout\s+-[bB]|switch\s+(-c|--create)|branch\s+(?!-)[\w./-]+)/, why: "work happens on main only (D-005); a branch needs the owner's explicit request" },
  { re: /\bgit\s+reset\s+--hard\b/, why: "git reset --hard discards work" },
  { re: /\bgit\s+clean\s+-[a-zA-Z]*f/, why: "git clean -f deletes untracked files" },
  // SQL only outside git commands, so a commit message mentioning it does not trigger.
  { re: /^(?!\s*git\s)[\s\S]*\b(DROP\s+(TABLE|DATABASE|SCHEMA)|TRUNCATE\s+TABLE?)\b/i, why: "destructive database statement" },
];

export function classify(command, level = "auto") {
  for (const r of DENY) if (r.re.test(command)) return { decision: "deny", reason: r.why };
  if (ENV_READ.test(command)) return { decision: "deny", reason: "reading a real .env file would put secrets into the conversation; ask the owner for the variable names instead" };
  for (const r of ASK) if (r.re.test(command) && (!r.strictOnly || level === "strict")) return { decision: "ask", reason: r.why };
  return null;
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    process.exit(0);
  }
  const cmd = input?.tool_input?.command;
  if (typeof cmd !== "string") process.exit(0);
  const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();
  const { level, warning } = approvalLevel(root);
  if (warning) process.stderr.write(`af-harness: ${warning}\n`);
  const r = classify(cmd, level);
  if (!r) process.exit(0);
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: r.decision,
        permissionDecisionReason: `af-harness: ${r.reason}.`,
      },
    }),
  );
  process.exit(0);
}

if (process.argv[1]?.endsWith("git-guard.mjs")) main();
