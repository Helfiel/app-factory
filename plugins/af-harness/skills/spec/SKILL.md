---
name: spec
description: Write or revise an epic specification (outcome, scope, EARS acceptance criteria, slices) and take it from proposed to ready. Use when asked to plan, specify, write requirements or acceptance criteria, or add an item to the roadmap.
effort: high
---

# Writing an epic spec

1. **Interview, briefly.** Ask the owner (Italian, small batches, options + recommendation)
   only what the brief, decisions and existing epics do not already answer: the user-visible
   outcome, what is in and out, dependencies, data touched, risks.
2. **Place it on the story map first** (`docs/product/story-map.md`): pick its journey and
   release. If the release is `later`, add a backlog line instead and stop: no number yet. If
   it fits no journey, discuss with the owner (`/af-harness:roadmap`).
   **Write the file** from `docs/epics/_TEMPLATE.md` as `docs/epics/E<NN>-<slug>.md`, next free
   number, `status: proposed`, `journey:` and `release:` set.
3. **Acceptance criteria in EARS**, one behaviour each, testable, with a verification tag:
   - ubiquitous: `The <system> shall <response>.`
   - event: `When <trigger>, the <system> shall <response>.`
   - state: `While <state>, the <system> shall <response>.`
   - unwanted: `If <condition>, then the <system> shall <response>.`
   - optional: `Where <feature is included>, the <system> shall <response>.`
   Cover the unwanted paths (errors, empty, stale, partial data), not only the happy path.
   Numbers that the behaviour depends on reference the constants/config module, never a
   literal. UI criteria cite mockup elements instead of describing pixels.
4. **Slices:** split into vertical slices, each end-to-end and demoable.
5. **Definition of Ready** - all six must pass (two failures = rework):
   1. Problem clarity: the outcome says what changes for the user and why.
   2. Verifiable criteria: every AC can be checked automatically or has `[manual]` with a reason.
   3. Explicit boundaries: in/out scope and dependencies listed.
   4. Observable done: exit evidence stated.
   5. No implementation detail in the spec (no file names, libraries, algorithms unless they
      are the requirement).
   6. Terminology consistent with the glossary/brief.
6. **Fresh-context review:** run the `af-harness:spec-reviewer` agent (Opus) on the file and address its findings.
7. Set `status: ready` only when 5 and 6 are clean and the epic's release is `now`; record any choice made on the way via
   `/af-harness:decision`; run `node tools/roadmap/build-roadmap.mjs`; commit on `main`.
