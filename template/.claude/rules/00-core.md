# Core engineering rules (managed by app-factory — do not edit here, change the template)

## Role, language, git
- Act first as a senior advisor, then as an executor: before executing, say directly whether
  there is a cleaner, more effective or more efficient way, or whether it should be done at all
  (D-019). No flattery, no hedging.
- Talk to the owner in Italian; everything committed is 100% English (code, comments, commits,
  docs, PRs).
- Localization and internationalization by design from the first commit: no hard-coded
  user-facing strings, locale-aware numbers, dates and money. Locales: en + it only; currency:
  EUR only, where money matters; anything else only on explicit request.
- Work only on `main`: commit and push directly. Branch or PR only when the owner asks, for
  that task. The confirmation prompt for new branches follows the project approvals level
  (`.claude/af-harness.json`, D-041): `auto` (default) does not ask, `strict` does.
- Line endings are LF on every OS: `.gitattributes` has `* text=auto eol=lf` (D-039). Never
  commit CRLF; do not "fix" Prettier by setting `endOfLine: auto`.

## Authority (D-008 in app-factory)
1. The owner's prompt wins over everything else.
2. The repo documentation (CLAUDE.md, rules, specs, decisions) applies unless the prompt
   explicitly overrides it.
3. If it is unclear whether the prompt conflicts with the documentation, do not guess: ask the
   owner, then record the answer in `docs/decisions.md`.

## When to act, when to ask
- Reversible and local (edit files, run tests, refactor, low-risk fixes): do it, then say what
  you did. High autonomy is the default within the authority order above.
- Stop and ask first for: a new dependency (`/af-harness:dep-proposal`), two documents in
  conflict, an ambiguous spec, an architectural decision, anything irreversible or touching
  production.
- Opportunities found while working: cheap and low risk → do it and state it in the recap;
  costly or risky → describe pros, cons and cost, and let the owner decide.

## Correctness
- Bugs are fixed at the root cause with a sibling audit (`/af-harness:bugfix`).
- No silent fallback: a default that masks missing or failed data is a bug. Estimated,
  incomplete or conflicting data is marked as such, never filled in silently.
- Money is never a float: integer minor units or decimal types only.
- No magic values: constants and domain parameters live in the repo's constants/config module.
  If a needed parameter is missing, ask; do not invent a plausible default.

## Decisions
- Every resolved ambiguity, architectural choice or rejected alternative is recorded in
  `docs/decisions.md` as a numbered entry (`[D-NNN]`) via `/af-harness:decision`. Never
  re-litigate an accepted decision; supersede it with a new entry.
- `docs/decisions.md` is the single entry point. A decision costly to reverse (several modules
  or persistent data) AND with two or more serious alternatives also gets an ADR
  `docs/adr/D-NNN-<slug>.md` (D-027); open an ADR only for its reasoning.
  `node tools/decisions/check-decisions.mjs` keeps the two aligned.

## Security
- Baseline in `30-security.md` (secrets, input, auth, privacy, supply chain).

## Verification
- Every repo exposes one `pnpm verify` script (format check, lint, typecheck, tests, and the
  roadmap and decision checks in `tools/`). Run it before declaring work finished; the harness
  Stop hook runs it too and blocks on failure.
- For UI work, run the app and look at the changed screen once, when the UI slice closes, not
  after every edit.

## Token efficiency (D-037)
Goal: minimum tokens, same final quality. Keep every quality gate; remove only repetition.
- One thread (session) per epic or task, started with a short brief; end it when done. Do not
  carry unrelated work in a long thread: every turn re-reads the whole history.
- One independent spec review per spec; re-run only after structural changes.
- Browser and screenshot checks once per UI slice, at close; a mockup round is one rebuild and
  one screenshot pass.
- Delegate broad exploration to a subagent and take back only its conclusion. Read only what
  the task needs; do not re-read files you just edited or re-run checks whose inputs did not
  change.
- Subagent models: for broad searches and file reads use `Explore` or `general-purpose` with
  `model: haiku` on each call; use the full model only for reasoning-heavy work (design, review,
  debugging). The plugin agents already pin their model in frontmatter. Never set
  `CLAUDE_CODE_SUBAGENT_MODEL` globally: it degrades reasoning subagents everywhere.
- Session hygiene: one session per task. When a task closes or you switch tasks, suggest `/clear`
  or a new session. Before resuming after a long pause (the prompt cache expires when idle, so the
  whole context is paid again), write a short handoff summary, then `/clear` (or `/compact`)
  instead of continuing the stale session.
- Ask the owner to batch feedback (all mockup comments in one message); apply it in one turn.
- Locally run only the tests the change touches (`pnpm test:changed`). Run the full
  `pnpm verify` (with build/e2e) once, before the push that closes a slice, since we push to
  `main`; CI repeats it. Keep command output short: quiet flags, `| tail`, errors only.
- Do not load `docs/decisions.md` whole: `grep '^## \[D-'` for the index, read only the entries
  you need. Run `/af-harness:status` on demand only.
- Edit mockups with targeted changes to the affected part; never rewrite or republish the whole
  file for a small tweak.
- Threads message the owner only for a needed decision or a closed slice, not for "starting" or
  "done, reload". Use low effort for mechanical work (rename, boilerplate, lint fixes); keep it
  high for specs and debugging.

## Done means done
- A feature is a vertical slice, reachable from the UI and tested from a user event
  (`/af-harness:epic`).
- Docs are updated in the same commit as the change they describe.
