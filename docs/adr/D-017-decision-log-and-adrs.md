# [D-017] One decision log, ADRs only for important decisions

- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Log entry:** `docs/decisions.md` [D-017]
- **Amended by:** [D-027]: the ADR criterion becomes impact AND real alternatives.

## Context
D-003 made `docs/decisions.md` the single numbered decision log, for app-factory and as a
harness rule. The owner asked to also adopt Exavo's practice of ADRs for important choices.
Exavo keeps two independent registers: dated decisions inside `docs/ROADMAP.md` and
`docs/adr/0001..0011`. The same kind of choice appears in either, and some in both (e.g. E37 is
in the roadmap decisions and in ADR-0010). Claude must search both to know what was decided.
A short log is cheap to load into context; full reasoning is not.

## Options considered
1. **Log only (status quo, D-003).** Compact and scannable. Large decisions lose their options
   and trade-offs, or the log entries grow until it is no longer cheap to read.
2. **Two registers (Exavo).** Full reasoning where needed. But there is no single place to
   check: decisions land in the wrong register or in both, and numbering is independent.
3. **ADR for everything.** Uniform. Too heavy for small choices, so small choices stop being
   recorded.
4. **One log plus linked ADRs (chosen).** Every decision has a log entry. Important ones add an
   ADR with the same id, linked from the entry. The criterion for "important" is explicit.

## Decision
Option 4. The ADR criterion is that at least one of these holds:
- the choice is costly to reverse;
- it touches several modules or persistent data;
- at least two serious alternatives were weighed.

ADR files are named `docs/adr/D-NNN-<slug>.md` and titled `# [D-NNN] ...`, with the same
status as their log entry. `tools/decisions/check-decisions.mjs` (zero dependencies, part of
`pnpm verify`) fails in any of these cases:
- duplicate or out-of-order ids;
- an invalid status, or a dangling `superseded by`;
- an ADR without its entry, or without the back link;
- a title id that differs from the file, or a status mismatch.

## Consequences
- Claude reads only the log and opens an ADR when it needs the reasoning.
- The skill `/af-harness:decision` applies the criterion.
- Existing repos with numbered ADRs (Exavo `0001..0011`) keep their files. In migration, each
  ADR gets a log entry that links it. The checker reports non-`D-NNN` names, so a repo adopts
  the checker only after renaming, or keeps its own layout without the checker.
- D-001 to D-016 predate the criterion. They stay log-only, with no retroactive ADRs.

## Revisit when
The log in any repo passes about 150 entries or 40 KB. At that point, split it by year or
archive superseded entries.
