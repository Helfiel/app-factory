---
name: roadmap
description: Build or re-plan the product story map (outcomes, user journeys, releases with Now/Next/Later horizons) and derive the epics from it. Use when asked to plan or re-plan the roadmap, decide what comes next, close a release, add a big feature idea, or when docs/product/story-map.md is still a draft.
effort: high
---

# Story map and roadmap (D-016)

The roadmap is a grid, not a list: columns are user journeys (one mockup page each), rows are
releases, an epic is one cell (journey x release). `docs/product/story-map.md` is the plan,
`docs/epics/E*.md` are the specs, `docs/ROADMAP.md` is generated from both. Talk to the owner
in Italian, small batches, options plus a recommendation.

## Build (first time, or a project migrating to the story map)
1. **Outcomes.** 3-5 measurable outcomes from the brief (`O1`...), each with a measure. An
   outcome describes a change for the user, not a feature.
2. **Journeys.** Walk a typical week of the primary user and list the activities in the order
   they happen (`J1`...): verb + object ("Review last week's spending"), never a technical
   component ("Bank sync"). Aim for 4-8; each gets one mockup page name. Enablers go to the first
   journey that needs them; `cross-cutting` is the exception, not a bucket.
3. **Walking skeleton (R1).** For every journey that the first outcome needs, the thinnest
   version a real user can complete end to end, deployed, with real data, including auth and
   deploy. It is ugly on purpose; it proves the architecture and the data path.
4. **Releases.** Each next release names the outcome it moves and its exit evidence (what the
   owner will observe, not "epics done"). Horizons: exactly one `now`, one or two `next`, the
   rest `later`. No dates unless the owner asks; order is the commitment.
5. **Epics.** Only for `now` and `next` cells: create them with `/af-harness:spec`, with
   `journey:` and `release:` in the front matter. `now` epics get full EARS criteria and live
   mockups (`/af-harness:mockup`); `next` epics stay stubs (`proposed`, outcome and scope only).
   Everything in `later` is a line in "Later backlog": no epic number, no spec, no mockup.
6. Run `node tools/roadmap/build-roadmap.mjs`, show the matrix, record the structure as a
   decision (`/af-harness:decision`), set `status: approved` in `story-map.md`, commit on `main`.

## Re-plan (rolling wave)
Run at every release exit, and whenever the owner adds an idea bigger than one epic.
1. Check the exit evidence of the `now` release with the owner; only then set it `done`.
2. Ask what was learned (usage, surprises, abandoned ideas). Move cells, split or drop
   journeys; a dropped epic becomes `cancelled` (its number is retired), never deleted.
3. Promote: the first `next` release becomes `now` (its stubs go through `/af-harness:spec` to
   `ready`), the first `later` release becomes `next` (its backlog lines become numbered stubs).
4. Append one line to "Re-planning log"; regenerate the roadmap; commit.

## Guardrails
- A new idea goes to the backlog line of its journey, not to a new epic, unless it lands in
  `now` or `next`.
- If an epic does not fit any journey, the journeys are wrong or the epic is not
  user-visible: discuss before using `cross-cutting`.
- Never write status or ordering in prose; the generator owns `docs/ROADMAP.md`.
