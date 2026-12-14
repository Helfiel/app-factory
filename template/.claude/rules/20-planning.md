---
paths:
  - "docs/epics/**"
  - "docs/ROADMAP.md"
  - "docs/product/**"
---
# Roadmap and requirements (managed by app-factory)

- One file per epic: `docs/epics/E<NN>-<slug>.md`, from `docs/epics/_TEMPLATE.md`. The id is
  permanent; cancelled numbers are retired, never reused.
- Status lives only in the epic front matter: `proposed`, `ready`, `in-progress`, `done`,
  `parked`, `cancelled`. Never write status anywhere else (not in CLAUDE.md, not in prose).
- `docs/ROADMAP.md` is generated: `node tools/roadmap/build-roadmap.mjs`. Edit epics, not the
  generated block. Decisions go to `docs/decisions.md` and are cited as `[D-NNN]`.
- Acceptance criteria use EARS, with stable ids `AC-<NN>.<n>` (append only; mark removed ones
  "withdrawn") and a verification tag. Every test that covers a criterion has its id in the
  test name; `build-roadmap.mjs --check` fails if an in-progress or done epic has an untraced
  criterion.
- `proposed → ready` only after the Definition of Ready passes and a fresh-context review by the
  `spec-reviewer` agent (`/af-harness:spec`). `in-progress → done` only after the epic's DoD
  (`/af-harness:epic`) and its exit evidence.
- Slices are a checklist inside the epic; there is no separate tasks file.
