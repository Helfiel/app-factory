#!/usr/bin/env node
// PreToolUse hook (D-040): denies every Google Drive / Docs / Sheets / Slides access unless the owner
// whitelisted it beforehand. No whitelist = always deny, listing and searching included.
// Cross-platform (Node only). Emits a `deny` decision, which user `allow` rules cannot override.
//
// Whitelist (owner-controlled, never committed): file IDs / folder IDs / full Drive URLs, from
//   - env AF_GDRIVE_ALLOW  (comma-separated), or
//   - ~/.claude/af-gdrive-allow.json  -> { "ids": ["<fileOrFolderId>", ...] }
// A call is allowed only if one of its string arguments contains a whitelisted ID. A call without any
// ID (search, list recent, list shared drives) is therefore always denied.
//
// Folder children (D-042): the hook has no Drive credentials, so it cannot resolve folder membership
// itself. Instead a PostToolUse pass (`gdrive-guard.mjs post`) looks at an ALLOWED search/list/create
// call that is strictly scoped to an allowed folder (`'<id>' in parents`, no `or`/`not`) and records the
// file IDs the connector returned in a per-session allowlist (os.tmpdir, 0600, keyed by session_id).
// The PreToolUse pass accepts whitelist + session IDs. Subfolders qualify only because a scoped search
// returned them as children; anything that never came out of an authorized search stays denied.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { homedir, tmpdir } from "node:os";

const MCP_RE = /^mcp__.*(google[\W_]*(drive|docs?|sheets?|slides?|workspace)|gdrive|gsuite|gworkspace)/i;
const URL_RE =
  /(drive|docs)\.google\.com|googleapis\.com\/(upload\/)?(drive|v4\/spreadsheets|v1\/documents|v1\/presentations)|\b(gdrive(?!-guard)|gdown|gws)\b|\brclone\b[^|;&]*\b(drive|gdrive)\b/i;

export function isDriveTool(name) {
  return typeof name === "string" && MCP_RE.test(name);
}

export function referencesDrive(toolName, toolInput) {
  if (!["Bash", "WebFetch", "WebSearch"].includes(toolName)) return false;
  const text = [toolInput?.command, toolInput?.url, toolInput?.query].filter((x) => typeof x === "string").join(" ");
  return URL_RE.test(text);
}

export function loadAllowlist(env = process.env, home = homedir()) {
  const ids = [];
  if (env.AF_GDRIVE_ALLOW) ids.push(...env.AF_GDRIVE_ALLOW.split(",").map((s) => s.trim()));
  const file = env.AF_GDRIVE_ALLOW_FILE ?? join(home, ".claude", "af-gdrive-allow.json");
  if (existsSync(file)) {
    const parsed = JSON.parse(readFileSync(file, "utf8")); // a broken file throws: caller fails closed
    if (Array.isArray(parsed.ids)) ids.push(...parsed.ids.map(String));
  }
  // Short or empty entries would match almost anything: ignore them.
  return ids.filter((s) => s.length >= 10);
}

const EXPAND_RE = /(search|list|create|copy)/i;
const ID_KEY_RE = /"(?:id|fileId|file_id)"\s*:\s*"([A-Za-z0-9_-]{10,})"/g;

function sessionDir(env) {
  return env.AF_GDRIVE_SESSION_DIR ?? tmpdir();
}

function sessionFile(sessionId, env = process.env) {
  const safe = String(sessionId ?? "").replace(/[^A-Za-z0-9_-]/g, "");
  return safe ? join(sessionDir(env), `af-gdrive-session-${safe}.json`) : null;
}

export function loadSessionIds(sessionId, env = process.env) {
  const f = sessionFile(sessionId, env);
  if (!f || !existsSync(f)) return [];
  try {
    const parsed = JSON.parse(readFileSync(f, "utf8"));
    return Array.isArray(parsed.ids) ? parsed.ids.map(String).filter((s) => s.length >= 10) : [];
  } catch {
    return []; // an unreadable session list only narrows access
  }
}

// True when the call is confined to one allowed folder: `'<id>' in parents`, nothing that widens it.
export function isFolderScoped(toolInput, ids) {
  const texts = strings(toolInput);
  if (texts.some((t) => /\b(or|not)\b/i.test(t.replace(/'[^']*'/g, "")))) return false;
  return ids.some((id) => texts.some((t) => t.includes(`'${id}' in parents`)));
}

export function extractIds(toolResponse) {
  const text = typeof toolResponse === "string" ? toolResponse : JSON.stringify(toolResponse ?? "");
  // The connector may return JSON nested in a JSON string: unescape one level before matching.
  const flat = text.replace(/\\"/g, '"');
  return [...new Set([...flat.matchAll(ID_KEY_RE)].map((m) => m[1]))];
}

export function recordChildren(input, env = process.env, home = homedir()) {
  const name = input?.tool_name;
  if (!isDriveTool(name) || !EXPAND_RE.test(name)) return [];
  const f = sessionFile(input.session_id, env);
  if (!f) return [];
  const known = [...loadAllowlist(env, home), ...loadSessionIds(input.session_id, env)];
  if (!isAllowed(input.tool_input, known)) return [];
  // Searches/lists must be scoped to one folder; create/copy already named an allowed parent.
  if (!/(create|copy)/i.test(name) && !isFolderScoped(input.tool_input, known)) return [];
  const added = extractIds(input.tool_response).filter((id) => !known.includes(id));
  if (added.length) {
    mkdirSync(sessionDir(env), { recursive: true });
    writeFileSync(f, JSON.stringify({ ids: [...loadSessionIds(input.session_id, env), ...added] }), { mode: 0o600 });
  }
  return added;
}

function strings(v, out = []) {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === "object") Object.values(v).forEach((x) => strings(x, out));
  return out;
}

export function isAllowed(toolInput, ids) {
  if (!ids.length) return false;
  const text = strings(toolInput).join("\n");
  return ids.some((id) => text.includes(id));
}

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: `af-harness: ${reason}` },
    }),
  );
  process.exit(0);
}

function post() {
  try {
    recordChildren(JSON.parse(readFileSync(0, "utf8")));
  } catch {
    // A PostToolUse failure only means fewer IDs get allowed: fail closed, stay silent.
  }
  process.exit(0);
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    deny("unreadable tool payload; Google Drive access is denied by default (D-040).");
  }
  const name = input?.tool_name;
  const viaTool = isDriveTool(name);
  if (!viaTool && !referencesDrive(name, input?.tool_input)) process.exit(0);
  let ids;
  try {
    ids = [...loadAllowlist(), ...loadSessionIds(input?.session_id)];
  } catch (e) {
    deny(`cannot parse the Google Drive whitelist (${e.message}); denied (fail closed).`);
  }
  // Raw access paths (curl, WebFetch) cannot be checked against IDs reliably: allow only when the
  // call names a whitelisted ID, same rule as the connector.
  if (isAllowed(input.tool_input, ids)) process.exit(0);
  deny(
    "Google Drive/Docs/Sheets/Slides is forbidden without the owner's explicit prior consent (D-040). " +
      "Do not search, list, read or write there. Ask the owner to name the file or folder and to whitelist its ID " +
      "(AF_GDRIVE_ALLOW or ~/.claude/af-gdrive-allow.json).",
  );
}

if (process.argv[1]?.endsWith("gdrive-guard.mjs")) process.argv[2] === "post" ? post() : main();
