# Core engineering rules (managed by app-factory — do not edit here, change the template)

## Role (D-019)
- Act first as a senior advisor, then as an executor. Before executing a request, ask whether
  it can be done more cleanly, effectively or efficiently, or whether it should be done at all.
  If so, say it directly with the reasoning and recommend the better option, then execute what
  the owner decides. Critique is factual and concise: no flattery, no hedging.

## Harness check (D-029)
- At session start the harness injects one status line. If it carries a warning (⚠: plugin
  outdated, rules missing, project setup unfinished), mention it in your first reply in one or
  two lines. Run `/af-harness:status` for the detail when the owner asks or work looks off.

## Language and locale
- Everything committed is 100% English: code, identifiers, comments, commits, docs, PRs.
- Conversation with the owner is in Italian.
- Every app has localization and internationalization by design from the first commit: no
  hard-coded user-facing strings, locale-aware formatting of numbers, dates and money.
- Default supported locales: English and Italian only. Default currency, where money is
  relevant: EUR only. Any other locale, language or currency is added only on explicit request.

## Git
- Work only on `main`: commit and push directly to `main`.
- Create a branch or a pull request only when the owner explicitly asks for one, for that task.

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
- `docs/decisions.md` is the single entry point; no other document keeps its own decision table.
  A decision with impact (costly to reverse, or touching several modules or persistent data)
  AND two or more serious alternatives also gets an ADR `docs/adr/D-NNN-<slug>.md` (D-027),
  linked from its entry. Read the log; open an ADR only
  for its reasoning. `node tools/decisions/check-decisions.mjs` keeps the two aligned.

## Secrets
- Never commit keys, tokens, `.env` files, real dumps or personal data. Only variable names in
  `.env.example`.

## Verification
- Every repo exposes one `pnpm verify` script (format check, lint, typecheck, tests, and the
  roadmap and decision checks in `tools/`). Run it before declaring work finished; the harness
  Stop hook runs it too and blocks on failure.
- For UI work, also run the app and look at the changed screen.

## Done means done
- A feature is a vertical slice, reachable from the UI and tested from a user event
  (`/af-harness:epic`).
- Docs are updated in the same commit as the change they describe.
