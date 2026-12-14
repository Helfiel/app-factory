---
name: decision
description: Record a resolved ambiguity, an architectural choice or a rejected alternative in the repo's decision log, with an ADR when the choice is important. Use when a choice is made that a future session would otherwise re-ask or re-litigate.
effort: low
---

# Recording a decision (D-017)

`docs/decisions.md` is the single entry point: every decision, small or large, has one entry
there. Important decisions also get an ADR file with the full reasoning, linked from the entry.
Read the log first; open an ADR only when you need its reasoning.

0. **You decide, a cheap agent writes (D-028).** The judgement stays here: what was chosen, the
   alternatives, whether the ADR criterion below is met and the ADR's reasoning. Once those are
   settled, hand the writing (numbering, the entry, the ADR file, the checker) to the
   `af-harness:decision-recorder` agent (Haiku) with a complete brief: title, date, decider,
   status, decision text, alternatives with reasons, `adr: yes|no` plus the ADR sections, and a
   superseded id if any. Check its result and commit. If the agent is unavailable, do steps 1-5
   yourself.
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
2. **ADR, only when the criterion is met (D-027).** Both conditions must hold:
   - **impact:** costly to reverse (data migration, rewrite of several modules, contract with a
     provider) OR touches several modules or persistent data (schema, data model, identity,
     money); AND
   - **real choice:** at least two serious alternatives were weighed.
   Many alternatives on a cheap, local choice (naming, labels, a default value, a UI detail) is
   still a log entry with an "Alternatives rejected" line, never an ADR. Typical ADRs: database,
   auth, data model, external providers, deployment, a dependency with wide reach.
   Then copy `docs/adr/_TEMPLATE.md` to `docs/adr/D-NNN-<slug>.md` (same number as the entry,
   title `# [D-NNN] ...`, same status), fill Context, Options considered, Decision,
   Consequences, Revisit when, and add to the log entry:
   `- **ADR:** [D-NNN-<slug>](adr/D-NNN-<slug>.md)`. Keep the log entry short: the reasoning
   lives in the ADR only.
3. **Never edit an accepted decision.** To change it, add a new entry (and ADR, if the criterion
   is met) that supersedes it; set the old entry and its ADR to `superseded by D-xxx`.
4. **Cite** `[D-NNN]` wherever code or docs depend on the decision. No local registers: an
   epic, spec or mockup never keeps its own decision table (D1, D2...). Its decisions go to the
   log and the epic lists them in its `decisions:` front matter and cites `[D-NNN]` in the text.
5. **Check:** `node tools/decisions/check-decisions.mjs` must pass (ids unique and ascending,
   statuses valid, every ADR linked from its entry with the same id and status).

Only the owner decides product goals, scope or irreversible steps; record those with
`Decider: owner`. Decisions Claude takes within its autonomy use `Decider: claude`.
