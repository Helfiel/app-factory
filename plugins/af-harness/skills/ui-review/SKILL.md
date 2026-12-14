---
name: ui-review
description: Conformance gate for a UI slice against the base UI rules, the brand parameters and the page mockup. Use before declaring any screen, component or UI change done.
effort: medium
---

# UI review gate

Run every check; report each as pass/fail with evidence. Do steps 1 and 7 yourself (they run
the tools and the app); then give the changed files, the mockup path and the screenshot paths to
the `af-harness:ui-reviewer` agent (Sonnet) for the remaining checks, and verify any fail it
reports before acting on it (D-028). Report each as pass/fail with evidence. A fail is fixed or explicitly
accepted by the owner (then recorded as an override with a decision).

1. **Tokens:** `node tools/design/build-tokens.mjs --check` passes (contrast and generated file
   up to date). No hard-coded hex/rgb or off-scale size in the changed files outside the
   allowlist in `DESIGN.md`.
2. **Mockup:** the screen matches its mockup in `docs/design/mockups/` for layout, hierarchy,
   density and states; any intended difference updated the mockup in the same change.
3. **States:** empty, loading (shaped skeleton), error, stale, estimated/partial and the domain
   states are implemented and distinguishable.
4. **Colour meaning:** accent used only per its role; status colours never decorative; colour
   never the only cue.
5. **Numbers and text:** `tabular-nums`; money/dates/percentages through the shared components;
   percentages next to absolutes; totals reconcile; every string in both en and it catalogs;
   layout holds with Italian strings.
6. **Charts:** not finer than the data; estimated periods hatched; key values printed;
   accessible table and keyboard operation.
7. **Platforms and themes:** run the app and take screenshots of the changed screen in light
   and dark, at the primary platform width and at each device in `brand.json`; look at them.
8. **Accessibility:** automated axe check where available; visible focus; reduced motion;
   touch targets ≥48 px on mobile.
9. **Anti-patterns:** none of the base list or the brand's list.
