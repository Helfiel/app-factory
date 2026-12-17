---
name: project-setup
description: Onboarding wizard: scope, brand, UX/UI parameters, story map. Use when setup docs are draft.
effort: medium
---

# Project setup wizard

Goal: fill `docs/product/brief.md`, `docs/design/brand.json`, `docs/design/DESIGN.md`,
`docs/product/story-map.md` and `docs/product/claude-project-instructions.md`, generate the
tokens and the roadmap and record the choices, in four phases and in this order. Ask in small
batches (max 3-4 questions per turn), always with options and a recommendation, in Italian.
Write each answer into the files as soon as it is given, so a pause loses nothing.

## Phase 0 - Preconditions
The repo must have been generated from the app-factory template: `.copier-answers.yml` exists
and `pnpm verify` passes. If not, stop and point the owner to app-factory
`docs/bootstrap-prompt.md` ([D-023]); never recreate the template by hand.

## Phase 1 - Scope (`brief.md`)
1. Purpose in one sentence; who uses it, how often, on which device, in which moment.
2. 3-5 measurable outcomes, written with ids in `story-map.md` "Outcomes"; explicit non-goals
   in the brief.
3. Domain: key concepts, data sources, sensitive data, regulatory constraints.
4. Locales and currency: default English + Italian and EUR. Add others only if the owner
   names them.
5. Data store: read `database` in `.copier-answers.yml` (default `postgres`, D-025). Confirm it
   against the domain: SQLite only for prototypes or local, single-writer apps. To switch, run
   `uvx --from "copier>=9.4,<10" copier update --data database=sqlite` while no migration exists.
6. Project type, by asking which statement fits best:
   - "Users work through lots of data: tables, filters, corrections" → `data-dense-tool`
   - "The product revolves around one figure or signal that users come back to read"
     → `insight-instrument`
   - "Users browse and discover items: places, products, articles" → `content-catalog`
   - "Users complete tasks and forms step by step" → `workflow-forms`
   - none fits → `other`, and ask for a reference product

## Phase 2 - Brand identity (`brand.json`)
Defaults by project type (propose them, the owner decides):

| Type | Accent role | Density | Primary platform |
|---|---|---|---|
| data-dense-tool | interactive | compact | desktop |
| insight-instrument | signature | comfortable | mobile |
| content-catalog | interactive | comfortable | mobile |
| workflow-forms | interactive | comfortable | desktop |

1. Name, tagline (en and it), tone of voice: write 3 "yes" and 3 "no" example sentences into
   `DESIGN.md` and confirm them.
2. Accent role: confirm `interactive` or `signature`. If signature, name the element it
   marks (`accent.signatureElement`); interactive elements then use a neutral or secondary.
3. Accent colour: propose 3 candidate pairs (light/dark), chosen so the hue differs from the
   status colours (red, amber, green) unless the owner wants otherwise. Compute contrast with
   `node tools/design/build-tokens.mjs --check` on a scratch copy and show the numbers. Build a
   comparison mockup `docs/design/mockups/brand-options.html` (light and dark, buttons, links,
   focus ring, a data table, a chart) so the owner chooses by looking.
4. Neutral temperature: `neutral`, `cool` or `warm`; keep the calibrated defaults unless the
   owner wants a temperature change, then re-check contrast.
5. Typography (D-018): two families, `display` and `data`. Always chosen here, never Inter or
   Roboto alone. The five pairs below are **illustrative only**, a starting palette: review
   them against this project's brief (domain, audience, tone of voice, reading length, data
   density, primary platform) and replace, drop or add pairs freely. A travel blog and a
   finance tool need different type; say why each proposed pair fits *this* project.

   | Display + data | Character | Fits, for example |
   |---|---|---|
   | Space Grotesk + IBM Plex Sans | technical, precise | data-dense tools, dashboards |
   | Manrope + Source Sans 3 | calm, neutral | finance, insight instruments |
   | Bricolage Grotesque + Public Sans | warm, approachable | workflows, forms, consumer apps |
   | Fraunces + Work Sans | editorial, expressive serif headings | travel, blogs, content catalogs |
   | Sora + Nunito Sans | friendly, rounded | personal and lifestyle apps, mobile-first |

   Tabular figures checked 2026-12-14 on the Google Fonts files: IBM Plex Sans, Source Sans 3
   and Nunito Sans have tabular digits by default; Public Sans and Work Sans provide `tnum`.
   Before proposing, verify every candidate family with the `af-harness:font-verifier` agent
   (Haiku), which runs `node tools/design/check-font.mjs` (D-028). It checks:
   - licence: OFL or similar, self-hostable;
   - tabular figures for the `data` family: default or `tnum`, so that `tabular-nums` works;
   - Latin Extended coverage, so that Italian accents and the € sign render;
   - the weights the token scale needs.
   Drop or replace any candidate it marks ✗, and quote its table when you show the options. A
   family that is not on Google Fonts needs a manual check of the same four points.
   Propose 3 final candidates and show them in `brand-options.html` with real copy from the
   brief, in Italian and English: a heading, a paragraph and a table of figures.
6. Shape (`sharp` 2/4 px or `soft` 4/8 px), density.
7. Brand-specific anti-patterns and forbidden icons.

## Phase 3 - UX/UI parameters
1. Platforms: desktop and mobile are always both supported; ask which is primary and the
   concrete devices to test (name and CSS viewport). Propose the `brand.json` defaults (Galaxy
   Z Fold 4 cover 344x882 and main 690x829, DPR 2.625; see DESIGN.md "Target devices") and let the
   owner edit, drop or add devices. PWA yes/no.
2. Theme: default `system`, both themes first-class (change only on explicit request).
3. Landing hierarchy: the hero figure and the fixed order of blocks → `DESIGN.md`.
4. Domain states and colours (e.g. simulated, estimated, confidence, granularity): key,
   en/it label, meaning, colour pair → `brand.json` `domainStates`; meaning → `DESIGN.md`.
5. Any override of the base UI rules (`.claude/rules/10-ui.md`) → `DESIGN.md` "Overrides".
6. Production context (D-020): fill `docs/operations/deployment.md` with the subdomain, the apps
   that share the VM and any deviation from the owner's standard target; keep the standard
   unless the owner says otherwise. Set its `status: approved`.

7. Approvals level (D-041): ask the owner whether hooks may confirm new branches too. `auto`
   (default, fewer interruptions: only irreversible commands such as `reset --hard`, `clean -f`,
   `DROP` ask) or `strict` (also asks before a new branch). Write the answer to
   `.claude/af-harness.json`; record it in `docs/decisions.md` only if not `auto`. Secrets, Google
   Drive and force pushes are denied at both levels; the env var `AF_APPROVALS` overrides the file.

## Phase 4 - Story map (`story-map.md`, D-016)
Run the "Build" part of `/af-harness:roadmap`: journeys (4-8, one mockup page each), the walking
skeleton R1, the next one or two releases with their outcome and exit evidence, the rest as
Later backlog lines. Create epics only for the `now` and `next` releases. The first mockup to
build is the R1 journey the owner will use first.

## Finish
1. `node tools/design/build-tokens.mjs` must pass (contrast) and write the tokens.
2. Record one `docs/decisions.md` entry per major choice (project type, accent and role,
   typography, primary platform, each override) via `/af-harness:decision`.
3. Set `status` to `approved` in `brief.md`, `brand.json` and `story-map.md` only after the
   owner confirms the summary; run `node tools/roadmap/build-roadmap.mjs`.
4. Replace the placeholder product name in `apps/web/src/i18n/messages/{en,it}.json`
   (`app.title`) and the description line of `README.md` with the approved name and purpose.
5. Fill `docs/product/claude-project-instructions.md` (D-019): repository, write scope and
   product purpose in the placeholders, nothing else changed unless the owner asks. Set its
   `status: approved`, show the block, and ask the owner to paste it into the claude.ai Project
   instructions, so the coordinator follows the advisor role, language and git rules too. Commit on `main`.
