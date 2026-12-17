import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDriveTool, referencesDrive, isAllowed, loadAllowlist } from "../scripts/gdrive-guard.mjs";

const script = fileURLToPath(new URL("../scripts/gdrive-guard.mjs", import.meta.url));
const ID = "1AbCdEfGhIjKlMnOpQrStUv";

test("matches Google connector tool names, not look-alikes", () => {
  for (const n of ["mcp__Google_Drive__search_files", "mcp__claude_ai_Google_Docs__read", "mcp__google-sheets__x", "mcp__gdrive__list", "mcp__Google_Slides__a"]) {
    assert.equal(isDriveTool(n), true, n);
  }
  for (const n of ["mcp__OneDrive__list", "mcp__Claude_Docs__read", "mcp__memory__memory_read", "Read", "Bash"]) {
    assert.equal(isDriveTool(n), false, n);
  }
});

test("flags raw Drive access through Bash and WebFetch", () => {
  assert.equal(referencesDrive("Bash", { command: "curl https://www.googleapis.com/drive/v3/files" }), true);
  assert.equal(referencesDrive("WebFetch", { url: "https://docs.google.com/document/d/x" }), true);
  assert.equal(referencesDrive("Bash", { command: "git status" }), false);
  assert.equal(referencesDrive("Bash", { command: "node scripts/gdrive-guard.mjs" }), false); // the hook's own name is not Drive access
  assert.equal(referencesDrive("Bash", { command: "gdrive list" }), true);
});

test("allowlist needs an ID inside the arguments; short entries are ignored", () => {
  assert.equal(isAllowed({ fileId: ID }, [ID]), true);
  assert.equal(isAllowed({ query: `'${ID}' in parents` }, [ID]), true);
  assert.equal(isAllowed({ query: "name contains 'x'" }, [ID]), false);
  assert.equal(isAllowed({ fileId: ID }, []), false);
  assert.deepEqual(loadAllowlist({ AF_GDRIVE_ALLOW: "a,,b" , AF_GDRIVE_ALLOW_FILE: "/nonexistent" }, "/nonexistent"), []);
});

function run(payload, env = {}) {
  const r = spawnSync("node", [script], {
    input: typeof payload === "string" ? payload : JSON.stringify(payload),
    env: { PATH: process.env.PATH, AF_GDRIVE_ALLOW_FILE: "/nonexistent", ...env },
    encoding: "utf8",
  });
  return { status: r.status, out: r.stdout ? JSON.parse(r.stdout) : null };
}

test("hook denies Drive tools by default, including a bare listing", () => {
  const r = run({ tool_name: "mcp__Google_Drive__list_recent_files", tool_input: {} });
  assert.equal(r.out.hookSpecificOutput.permissionDecision, "deny");
});

test("hook lets non-Drive tools through and denies an unreadable payload", () => {
  assert.equal(run({ tool_name: "Bash", tool_input: { command: "ls" } }).out, null);
  assert.equal(run("not json").out.hookSpecificOutput.permissionDecision, "deny");
});

test("whitelisted ID passes via env or file; other IDs and ID-less calls stay denied", () => {
  const env = { AF_GDRIVE_ALLOW: ID };
  assert.equal(run({ tool_name: "mcp__Google_Drive__read_file_content", tool_input: { fileId: ID } }, env).out, null);
  assert.equal(run({ tool_name: "mcp__Google_Drive__read_file_content", tool_input: { fileId: "OTHERIDOTHERID" } }, env).out.hookSpecificOutput.permissionDecision, "deny");
  assert.equal(run({ tool_name: "mcp__Google_Drive__search_files", tool_input: { query: "x" } }, env).out.hookSpecificOutput.permissionDecision, "deny");
  const f = join(mkdtempSync(join(tmpdir(), "gd-")), "allow.json");
  writeFileSync(f, JSON.stringify({ ids: [ID] }));
  assert.equal(run({ tool_name: "mcp__Google_Drive__get_file_metadata", tool_input: { fileId: ID } }, { AF_GDRIVE_ALLOW_FILE: f }).out, null);
});

// --- D-042: children of an allowed folder, via a per-session allowlist ---
const CHILD = "1ChildFileIdAAAAAAAAAA";
const SUB = "1SubFolderIdBBBBBBBBB";
const FOLDER = "1FolderIdWhitelistedXX";
const sessionDir = () => mkdtempSync(join(tmpdir(), "gd-sess-"));
const envFor = (d) => ({ AF_GDRIVE_ALLOW: FOLDER, AF_GDRIVE_SESSION_DIR: d });
const resp = { content: [{ type: "text", text: JSON.stringify({ files: [{ id: CHILD, name: "viaggio-v8" }, { id: SUB }] }) }] };
const search = (q, sid = "s1", response = resp) => ({ session_id: sid, tool_name: "mcp__Google_Drive__search_files", tool_input: { query: q }, tool_response: response });
const runPost = (p, e) => spawnSync("node", [script, "post"], { input: JSON.stringify(p), env: { PATH: process.env.PATH, AF_GDRIVE_ALLOW_FILE: "/nonexistent", ...e }, encoding: "utf8" });
const readAs = (id, e, sid = "s1") => run({ session_id: sid, tool_name: "mcp__Google_Drive__read_file_content", tool_input: { fileId: id } }, e).out;
const denied = (out) => out?.hookSpecificOutput.permissionDecision === "deny";

test("child file is denied until a folder-scoped search returned it, and only in that session", () => {
  const e = envFor(sessionDir());
  assert.equal(denied(readAs(CHILD, e)), true);
  runPost(search(`'${FOLDER}' in parents`), e);
  assert.equal(readAs(CHILD, e), null);
  assert.equal(readAs(SUB, e), null);
  assert.equal(denied(readAs(CHILD, e, "other-session")), true);
  assert.equal(denied(readAs("1NeverReturnedByAnySearch", e)), true);
});

test("widened or unscoped searches record nothing", () => {
  const e = envFor(sessionDir());
  for (const q of [`'${FOLDER}' in parents or name contains 'x'`, `not '${FOLDER}' in parents`, "name contains 'x'", `name = '${FOLDER}'`]) {
    runPost(search(q), e);
  }
  assert.equal(denied(readAs(CHILD, e)), true);
});

test("a created file in an allowed folder is readable; plain reads never expand", () => {
  const e = envFor(sessionDir());
  runPost({ session_id: "s1", tool_name: "mcp__Google_Drive__read_file_content", tool_input: { fileId: FOLDER }, tool_response: resp }, e);
  assert.equal(denied(readAs(CHILD, e)), true);
  runPost({ session_id: "s1", tool_name: "mcp__Google_Drive__create_file", tool_input: { parentId: FOLDER, title: "n" }, tool_response: { id: "1NewlyCreatedFileIdZZZ" } }, e);
  assert.equal(readAs("1NewlyCreatedFileIdZZZ", e), null);
});

test("subfolders chain only through a scoped search that returned them", () => {
  const e = envFor(sessionDir());
  const GRAND = "1GrandChildFileIdCCCCC";
  runPost(search(`'${SUB}' in parents`, "s1", { files: [{ id: GRAND }] }), e); // SUB not yet returned
  assert.equal(denied(readAs(GRAND, e)), true);
  runPost(search(`'${FOLDER}' in parents`), e);
  runPost(search(`'${SUB}' in parents`, "s1", { files: [{ id: GRAND }] }), e);
  assert.equal(readAs(GRAND, e), null);
});

test("a broken whitelist file fails closed", () => {
  const f = join(mkdtempSync(join(tmpdir(), "gd-")), "allow.json");
  writeFileSync(f, "{oops");
  const r = run({ tool_name: "mcp__Google_Drive__get_file_metadata", tool_input: { fileId: ID } }, { AF_GDRIVE_ALLOW_FILE: f });
  assert.equal(r.out.hookSpecificOutput.permissionDecision, "deny");
});
