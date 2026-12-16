---
name: epic
description: Start, implement and close an epic or feature against its spec.
effort: medium
---

# Epic workflow

## Start
0. One epic = one fresh thread with a short brief (epic id, goal); end it at Close. Do not
   continue an old thread for the next epic (D-037).
1. Read the epic/spec file, its dependencies, and the decisions it cites. Read only what the
   repo's READ routing table says the task needs; never load every doc "for context".
2. If the epic has UI, open its mockup. A screen without an approved mockup is not built:
   create the mockup first and ask for approval.
3. If the spec is ambiguous, or conflicts with another document or a decision, stop and ask.
   Do not pick a side.
4. The epic must be `ready` (Definition of Ready passed, see `/af-harness:spec`). Set
   `status: in-progress` in its front matter and regenerate the roadmap
   (`node tools/roadmap/build-roadmap.mjs`).

## Implement
Talk to the owner only for a decision or a closed slice (D-037). Mechanical steps: low effort.
5. Write the tests that encode the acceptance criteria first; each test name contains its
   `AC-<NN>.<n>` id.
6. Implement the minimum that makes them pass. Constants and economic or domain parameters go
   in the repo's config/constants module, never inline.

## Definition of Done (all required)
- Every acceptance criterion addressed explicitly, by ID, and covered by a passing test.
- **Vertical slice:** domain logic, persistence, route/action and a real screen wired to real
  data. Domain logic alone is not done.
- **Reachable:** an AC describing an operator action is done only when the action is reachable
  from the UI and exercised by a test that starts from a keyboard or mouse event, not only by
  calling the function.
- Lint, typecheck, tests and build pass. Locally run only affected tests while working;
  full `pnpm verify`, build/e2e and `/af-harness:ui-review` once, before the push closing a slice.
- Docs updated in the same commit (state, data model, design, roadmap/status), per the repo's
  WRITE routing table. A new decision goes to the decision log.

## Close
7. Set `status: done` only when the exit evidence is met, add a short note of what shipped,
   regenerate the roadmap and make sure `build-roadmap.mjs --check` passes (every AC traced).
   A deviation from the spec updates the spec in place and gets a `[D-NNN]` decision.
