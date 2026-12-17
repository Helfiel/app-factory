// Approval level of the harness hooks (D-041). One level per project, set in `.claude/af-harness.json`
// ({ "approvals": "auto" | "strict" }), overridable with the env var AF_APPROVALS.
//   auto   (default) - no confirmation prompts except irreversible destructive commands.
//   strict           - also confirm new branches (D-005).
// Never configurable, whatever the level: secrets (protect-files), Google Drive (D-040) and
// force pushes (git-guard deny).
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

export const LEVELS = ["auto", "strict"];
export const DEFAULT_LEVEL = "auto";

// Returns { level, warning? }. An invalid value fails closed to "strict" and says why.
export function approvalLevel(root, env = process.env) {
  if (env.AF_APPROVALS !== undefined && env.AF_APPROVALS !== "") {
    const v = env.AF_APPROVALS.trim().toLowerCase();
    return LEVELS.includes(v)
      ? { level: v }
      : { level: "strict", warning: `AF_APPROVALS="${env.AF_APPROVALS}" is invalid (use auto or strict); using strict` };
  }
  const file = root ? join(root, ".claude", "af-harness.json") : "";
  if (file && existsSync(file)) {
    try {
      const v = String(JSON.parse(readFileSync(file, "utf8")).approvals ?? DEFAULT_LEVEL).toLowerCase();
      return LEVELS.includes(v)
        ? { level: v }
        : { level: "strict", warning: `${file}: approvals "${v}" is invalid (use auto or strict); using strict` };
    } catch (e) {
      return { level: "strict", warning: `cannot parse ${file} (${e.message}); using strict` };
    }
  }
  return { level: DEFAULT_LEVEL };
}
