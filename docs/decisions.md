# Decisions

## [D-001] One repository for the whole factory
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** Standardise approach, libraries, UX and harness across independent apps.
- **Decision:** One repo, `app-factory`, holding the harness plugin, the Copier template,
  config packages and the shadcn registry, each distributed by its own mechanism.
- **Alternatives rejected:** a monorepo containing all apps (different deploys and data
  sensitivity, lockstep upgrades); a runtime npm UI library (forces React/Tailwind lockstep
  across apps with four different visual identities); a GitHub template repo (one-shot copy,
  no updates).
- **Consequences:** existing apps adopt pieces opportunistically; nothing forces a migration.

## [D-002] Template baseline: Next.js 16 App Router, Tailwind CSS 4
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** New projects start on Next.js 16 (App Router) and Tailwind CSS 4.
- **Alternatives rejected:** Pages Router (secondary paradigm, legacy of two existing apps);
  two template variants (double maintenance for a single developer).
- **Consequences:** existing Pages Router apps are not forced to migrate.

## [D-003] Decision log format: single numbered `docs/decisions.md`
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** One `docs/decisions.md` per repo with `[D-NNN]` entries, for app-factory and
  as a harness rule for every app.
- **Alternatives rejected:** one ADR file per decision (harder to search, more context cost).

## [D-004] Language, i18n and locale defaults
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** Repositories 100% English; conversation with Claude in Italian. Every future
  app has l10n/i18n by design and starts with English and Italian only, and EUR as the only
  currency where money is relevant. Anything else is added only explicitly.

## [D-005] Work on `main` only
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** By default all work is committed and pushed directly to `main`. Branches and
  pull requests only on explicit request, for that task.

## [D-006] Harness distribution: account plugin + in-repo rules + git/CI enforcement
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** Claude (delegated by owner)
- **Context:** The owner uses Claude Code both in VS Code and in cloud sessions/project
  threads. Verified in the Claude Code docs (2026-12-14): cloud sessions do not add
  marketplaces declared in a repo's `.claude/settings.json`; cloud project threads ignore a
  repo's settings hooks; plugins enabled on the claude.ai account load in cloud threads and
  sync to local terminal/VS Code sessions; a repo's `CLAUDE.md` and `.claude/rules/` load
  everywhere; a plugin cannot ship CLAUDE.md content.
- **Decision:**
  1. Skills, agents and hooks ship in the `af-harness` plugin, enabled once on the owner's
     claude.ai account (marketplace `Helfiel/app-factory`).
  2. Always-on rules ship as `.claude/rules/*.md` inside each repo, via the Copier template.
  3. Anything that must never happen is enforced also by git pre-commit hooks and CI, because
     Claude hooks are fast feedback, not a guarantee on every surface.
- **Alternatives rejected:** marketplace declared in each repo's settings (does not reach
  cloud); vendoring skills into every repo (duplicates load when the plugin is also enabled,
  drifts between repos).

## [D-007] Hook strictness: block, confirm, fix
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** Claude (delegated by owner)
- **Decision:** Three levels. *Block* (deny) only what is never legitimate for the agent:
  editing secrets/protected paths, force pushes. *Confirm* (ask) what is legitimate only on
  explicit request: new branches (D-005), hard resets, `git clean -f`, destructive SQL. *Fix*
  (feedback that Claude must resolve): formatter after each edit, `pnpm verify` before the
  turn ends when the session changed the repo. Hooks are dependency-free Node scripts.
- **Alternatives rejected:** blocking lint/typecheck on every edit (slow, interrupts multi-file
  changes mid-way); warnings only (ignored under pressure); bash/PowerShell scripts (not
  portable between VS Code on Windows and cloud on Linux).

## [D-008] Authority order and autonomy
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** Claude works with a high level of autonomy, but always in this order:
  (1) the owner's prompt; (2) the repo documentation, which yields only when the prompt
  explicitly overrides it. When a conflict between prompt and documentation is uncertain,
  Claude asks the owner and records the answer as a decision. Reversible, local work is done
  and reported; new dependencies, document conflicts, ambiguous specs, architectural choices
  and irreversible or production actions require asking first.

## [D-009] Default design baseline and override precedence
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** Clivans and Exavo share most UI rules (tokens as single source, calibrated
  light/dark pairs, accent separate from status, mandatory states, explainable figures,
  mockups first, WCAG AA) and differ on accent role, default theme, platform and fonts.
- **Decision:** The shared rules ship as `template/.claude/rules/10-ui.md`. Defaults:
  accent role chosen per project by the setup wizard according to project type
  (`interactive` or `signature`); theme follows the system with both themes first-class;
  desktop and mobile always supported, the primary one chosen per project; fonts always
  chosen at setup (two roles, display and data), from three suggested pairs, never Inter or
  Roboto alone. A project's `DESIGN.md` "Overrides" section wins over the base, each override
  with its own decision entry.
- **Alternatives rejected:** one fixed accent role for all apps (fits either finance tools or
  insight instruments, not both); a default font pair (homogenises brands).

## [D-010] Brand parameters in `brand.json` with a JSON Schema
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** Claude (delegated by owner)
- **Decision:** Brand and UX parameters live in `docs/design/brand.json` validated by
  `brand.schema.json`; `tools/design/build-tokens.mjs` (zero dependencies) generates Tailwind 4
  tokens and fails on WCAG contrast violations. Type scale, spacing and contrast thresholds
  are fixed in the generator, not parameters.
- **Alternatives rejected:** YAML (needs a parser dependency in every project); parameters
  only in prose (cannot be checked or turned into tokens).

## [D-011] Onboarding gate for new projects
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** New projects start with `brief.md` and `brand.json` in `status: draft`. An
  always-on rule (`05-project-setup.md`) makes Claude run `/af-harness:project-setup` (scope,
  then brand identity, then UX/UI) before any other work. Implemented as a rule, not a hook,
  so it works in VS Code, cloud sessions and project threads alike.

## [D-012] Roadmap generated from epic front matter; one status vocabulary
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** The four apps track status in several places (epic, roadmap table, even
  CLAUDE.md), which drifts, and use four different status vocabularies.
- **Decision:** Status lives only in each epic's front matter, from a fixed set: proposed,
  ready, in-progress, done, parked, cancelled. `tools/roadmap/build-roadmap.mjs` generates the
  dependency graph and work order in `docs/ROADMAP.md`; `--check` fails CI if it is stale.
  Epic ids are permanent; cancelled numbers are retired. Decisions are never written inside
  the roadmap. The roadmap stays in the repo, not in GitHub Issues/Projects.
- **Alternatives rejected:** a hand-maintained status table (drifts); an `implemented` status
  for work awaiting real-data evidence (expressed instead as open exit evidence that blocks
  `done`).

## [D-013] EARS acceptance criteria with stable ids and test traceability
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** All acceptance criteria, UI included, use EARS with ids `AC-<NN>.<n>` (append
  only) and a verification tag; test names carry the id; `build-roadmap.mjs --check` fails when
  an in-progress or done epic has a criterion with no test mentioning it (except `[manual]`
  and withdrawn). UI criteria cite mockup elements rather than describing pixels.

## [D-014] Definition of Ready, fresh-context review, slices inside the epic
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** An epic becomes `ready` only after the six-dimension Definition of Ready
  (from Clivans) and a review by the `spec-reviewer` agent with no prior context. Vertical
  slices are a checklist inside the epic; no separate tasks file.
- **Alternatives rejected:** a separate `tasks.md` (one more file to keep in sync).

## [D-015] Mockup-first, constrained
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** Exavo's mockup → comment → epic loop surfaces real requirements early, but in its
  current form it costs ~570 KB of HTML (≈140k tokens) for 8 mockups, copies token values into
  four places, writes acceptance criteria as layout descriptions, and keeps every mockup alive
  forever while most of the app is designed before it is built.
- **Decision:** Mockup-first is the default, with seven constraints: (1) just in time, only the
  next one or two epics; (2) a mockup is live until its epic is done, then frozen, and the
  running app plus screenshots become the reference; (3) mockups inline the generated tokens,
  never copied values; (4) two-way alignment checked by script via `data-ac` attributes;
  (5) shared kit (shell, states, components, review bar) in app-factory, built by a
  zero-dependency Node script, 40 KB budget per page fragment; (6) acceptance criteria describe
  behaviour in EARS and cite mockup elements, not pixels; (7) optionally publish a mockup as a
  private Artifact for inline comments.
- **Alternatives rejected:** mockups for the whole app up front (big design up front, rewritten
  anyway); permanently live mockups (double maintenance); per-project Python generators.

## [D-016] Roadmap as a story map with Now/Next/Later horizons
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** A flat list of numbered epics does not survive mockup-first work. In Exavo the
  epics were cut by technical capability while mockups are cut by user journey, so screens
  had no owning epic, the list grew from 30 to 37 epics in four days and was reordered several
  times, and far-future epics carried detailed specs that were rewritten anyway.
- **Decision:** The plan is `docs/product/story-map.md` (user story mapping, Patton): outcomes
  at the top, user journeys as columns (each one mockup page), releases as rows, R1 a walking
  skeleton (Cockburn) that is deployed and uses real data. An epic is one journey x release cell
  (`journey:`/`release:` front matter). Horizons `now`/`next`/`later` (one `now`): only `now`
  epics are fully specified with live mockups, `next` epics are stubs, `later` ideas are backlog
  lines with no epic number. The map is re-planned at every release exit (rolling wave). The
  generator renders the matrix and enforces these rules in `--check`. Project setup gains a
  fourth phase that builds the first map; skill `/af-harness:roadmap`.
- **Alternatives rejected:** a numbered list with phases (reshuffled constantly, numbers
  assigned too early); dated timelines (false precision for a single-owner product); a separate
  release-plan file (one more document to keep in sync).

## [D-017] One decision log, ADRs only for important decisions
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** `docs/decisions.md` stays the single entry point with one `[D-NNN]` entry per
  decision; a decision that is costly to reverse, touches several modules or persistent data,
  or weighed two or more serious alternatives also gets `docs/adr/D-NNN-<slug>.md`, linked from
  its entry. `tools/decisions/check-decisions.mjs` enforces the link both ways.
- **Alternatives rejected:** two separate registers as in Exavo (decisions land in the wrong one
  or in both, two places to search); log only (loses the reasoning of big choices); ADR only
  (heavy for small choices, slow to scan).
- **ADR:** [D-017-decision-log-and-adrs](adr/D-017-decision-log-and-adrs.md)

## [D-018] Font suggestions are five illustrative pairs, adapted per project
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** D-009 fixed "three suggested pairs" at setup. One fixed list cannot fit both a
  travel blog and a finance tool.
- **Decision:** The setup wizard ships five illustrative display + data pairs, each with its
  character and example fit. The new project's agent must review the list against the
  project's brief, may replace, drop or add pairs, justifies each proposal for that project,
  and shows three final candidates in the brand-options mockup. This amends only the font
  clause of D-009; the rest of D-009 stands.
- **Alternatives rejected:** a fixed shortlist (homogenises brands across domains); no examples
  (the agent drifts to the most common defaults such as Inter).

## [D-019] Advisor-first role, everywhere including the project coordinator
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** Claude acts first as a senior advisor, then as an executor: before executing it
  checks whether the request can be done more cleanly, effectively or efficiently, says so with
  a recommendation, then executes what the owner decides. The rule is in `00-core.md` (code
  sessions of every app) and in `docs/product/claude-project-instructions.md`, a block that
  `/af-harness:project-setup` fills and the owner pastes into the claude.ai Project
  instructions, because the project coordinator does not read repo rules. The same block
  carries language, git and authority rules.
- **Alternatives rejected:** rule only in `00-core.md` (the coordinator never sees it); rule only
  in project instructions (code sessions in VS Code would miss it).

## [D-020] Production deployment context in every project
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** Every project carries `docs/operations/deployment.md`, a context document that
  gives every session full visibility of the production target: the owner's standard (OCI
  Always Free ARM64 VM shared by the apps, one Caddy, one subdomain per app, native arm64 CI
  images on GHCR pinned by commit SHA, separate migrate step, readiness check, encrypted
  off-box backups verified by restore), the lessons from SPFA (env `$` interpolation, silent
  stale deploys, truncated backups) and what Claude may not do on production. Setup fills the
  per-project values. The update mechanism (watchtower is archived since 2025-12-17) is left
  open for a separate decision.
- **Alternatives rejected:** no deploy context until the first deploy (design choices made blind
  to the target, e.g. path routing or schema changes at boot).

## [D-021] Image updates: SHA tags, a moving `prod` tag, maintained watchtower fork
- **Date:** 2026-12-14 · **Status:** proposed · **Decider:** owner
- **Context:** SPFA auto-updates with `containrrr/watchtower` on `:latest`. That project was
  archived on 2025-12-17, `:latest` gives no real rollback, and a red CI build left production
  silently on the old image (SPFA TS-026). The owner wants the cleanest option with the same
  comfort as watchtower.
- **Decision:** CI tags images with the commit SHA and moves `prod` to it after build and tests;
  the maintained fork `nicholas-fedor/watchtower` (drop-in replacement, releases through
  Dec 2026) pulls `:prod`; a manual Rollback workflow re-points `prod`; a post-deploy job checks
  `/version` and fails loudly. Details: `docs/infrastructure.md`.
- **Alternatives rejected:** CI deploying over SSH with a deploy key (an inbound credential in
  GitHub and more moving parts); What's Up Docker (UI and 30+ notifiers, more than needed);
  keeping the archived watchtower (no security fixes).
