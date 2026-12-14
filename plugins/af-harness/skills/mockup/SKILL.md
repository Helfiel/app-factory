---
name: mockup
description: Create or revise an HTML mockup for the next screen or flow, iterate on it with the owner, and keep it aligned with the epic's acceptance criteria. Use when a screen has no mockup, when the owner wants to see or change a layout, or before building UI.
effort: medium
---

# Mockup loop (D-015)

1. **Check timing.** Only mock screens of the `now` release (and, at low fidelity, `next`).
   One page per journey of the story map: the page grows release by release, each epic adding
   its part and its `data-ac` markers. If the
   owner asks for a later one, say so and offer a low-fidelity sketch instead.
2. **Write the fragment** `docs/design/mockups/src/<page>.html`:
   - header comment: `title:`, `epic: E<NN>`, `status: live`
   - kit classes only (`af-shell`, `af-card`, `af-table`, `af-badge`, `af-banner`, `af-empty`,
     `af-skeleton`, ...) and token variables; no copied colour values, no business logic
   - every state with `data-show-state="ready|empty|loading|error|stale|partial"` plus the
     domain states; realistic synthetic data including edge cases (long names, zero, negative,
     missing months, Italian strings)
   - elements that realise a criterion carry `data-ac="AC-<NN>.<n>"`
   - stay under the 40 KB budget; repeated parts belong in the kit (propose a kit change)
3. **Build** with `node tools/design/build-mockups.mjs`, open it with the review bar (light/dark,
   device widths from `brand.json`, states, AC overlay) and screenshot light and dark at the
   primary width and the smallest device; look at them before showing the owner.
4. **Show and iterate.** Send the screenshots. Optionally publish the built page as a private
   Artifact so the owner can comment on the page itself. Apply each round of comments to the
   fragment, rebuild, re-screenshot.
5. **Align on approval.** Write or update the epic's EARS criteria (behaviour, citing
   `mockups/<page>.html`), add the `data-ac` markers, run
   `node tools/roadmap/build-roadmap.mjs --check`, record notable choices with
   `/af-harness:decision`, update the mockup table in `DESIGN.md`. Commit on `main`.
6. **Freeze** when the epic is done: set `status: frozen` in the fragment header. Later changes
   start from a new fragment covering only the part that changes.
