---
name: decision
description: Record a resolved ambiguity, an architectural choice or a rejected alternative in the repo's decision log, with an ADR when the choice is important. Use when a choice is made that a future session would otherwise re-ask or re-litigate.
---

# Recording a decision (D-017)

`docs/decisions.md` is the single entry point: every decision, small or large, has one entry
there. Important decisions also get an ADR file with the full reasoning, linked from the entry.
Read the log first; open an ADR only when you need its reasoning.

1. **Log entry, always.** Append to `docs/decisions.md` (create it from the template if missing)
   with the next free number, never reused:
   ```
   ## [D-NNN] <title>
   - **Date:** YYYY-MM-DD · **Status:** accepted · **Decider:** owner | claude
   - **Context:** the question, 1-2 lines (omit when the title says it)
   - **Decision:** what was chosen, 1-3 lines
   - **Alternatives rejected:** each with a one-line reason
   ```
   Statuses: `proposed`, `accepted`, `superseded by D-xxx`, `withdrawn`.
2. **ADR, only when the criterion is met.** Write one if at least one holds:
   - costly to reverse (migration of data, rewrite of several modules, contract with a provider);
   - touches several modules or persistent data (schema, data model, identity, money);
   - at least two serious alternatives were weighed.
   Typical: database, auth, data model, external providers, deployment, a new dependency with
   wide reach. Not: naming, a default value, a local refactor, a UI detail.
   Then copy `docs/adr/_TEMPLATE.md` to `docs/adr/D-NNN-<slug>.md` (same number as the entry,
   title `# [D-NNN] ...`, same status), fill Context, Options considered, Decision,
   Consequences, Revisit when, and add to the log entry:
   `- **ADR:** [D-NNN-<slug>](adr/D-NNN-<slug>.md)`. Keep the log entry short: the reasoning
   lives in the ADR only.
3. **Never edit an accepted decision.** To change it, add a new entry (and ADR, if the criterion
   is met) that supersedes it; set the old entry and its ADR to `superseded by D-xxx`.
4. **Cite** `[D-NNN]` wherever code or docs depend on the decision.
5. **Check:** `node tools/decisions/check-decisions.mjs` must pass (ids unique and ascending,
   statuses valid, every ADR linked from its entry with the same id and status).

Only the owner decides product goals, scope or irreversible steps; record those with
`Decider: owner`. Decisions Claude takes within its autonomy use `Decider: claude`.
