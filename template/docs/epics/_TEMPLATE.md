---
id: E00
title: Short imperative title
status: proposed
journey: J1
release: R1
order: 0
depends_on: []
mockups: []
decisions: []
---
# E00 — Short imperative title

<!-- Copy to docs/epics/E<NN>-<slug>.md. The id is permanent: never renumber, never reuse a
cancelled number. Status lives ONLY in the front matter above; docs/ROADMAP.md is generated
from it (node tools/roadmap/build-roadmap.mjs). Statuses: proposed, ready, in-progress, done,
parked, cancelled. `journey` and `release` place the epic in one cell of
docs/product/story-map.md (D-016): an epic is a journey x release slice. Epics exist only for
releases in the `now` or `next` horizon; `order` sorts epics inside their release.
Decisions are never tabled here: record them in docs/decisions.md, list their ids in
`decisions:` and cite [D-NNN] in the text. -->

## Outcome
<!-- What the user can observe when this is done, in 1-3 sentences. No implementation. -->

## Scope
- **In:**
- **Out:**

## Acceptance criteria
<!-- EARS, one per line, stable id AC-<epic>.<n>, never renumbered (append; mark removed ones
"withdrawn"). Each ends with its verification: [unit] [integration] [e2e] [manual].
Test names must contain the id, e.g. it("AC-12.3 shows the stale badge ...").
Patterns:
  ubiquitous   The <system> shall <response>.
  event        When <trigger>, the <system> shall <response>.
  state        While <state>, the <system> shall <response>.
  unwanted     If <condition>, then the <system> shall <response>.
  optional     Where <feature is included>, the <system> shall <response>.
UI criteria may cite mockup elements: "... as in mockups/overview.html#kpi-strip". -->
- **AC-00.1** When ..., the app shall .... [e2e]

## UI
<!-- Mockup(s), states covered, primary platform notes. "None" if no UI. -->

## Data
<!-- Tables/columns/files touched, migrations. -->

## Risks and open questions

## Exit evidence
<!-- What proves it works beyond tests (real data run, owner check). Open items block "done". -->

## Slices
<!-- Vertical slices, each end-to-end (domain + persistence + route + screen + tests). -->
- [ ] Slice 1 —
