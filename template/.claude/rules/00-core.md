# Core engineering rules (managed by app-factory — do not edit here, change the template)

## Language
- Everything committed is in English: code, identifiers, comments, commits, docs, PRs.
- Conversation with the owner is in Italian. UI language is decided per app in its CLAUDE.md.

## When to act, when to ask
- Reversible and local (edit files, run tests, create a branch): do it, then say what you did.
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

## Secrets
- Never commit keys, tokens, `.env` files, real dumps or personal data. Only variable names in
  `.env.example`.

## Done means done
- A feature is a vertical slice, reachable from the UI and tested from a user event
  (`/af-harness:epic`).
- Docs are updated in the same commit as the change they describe.
