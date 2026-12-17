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
- **Amended by:** [D-027] (ADR criterion).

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
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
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
- **ADR:** [D-021-image-updates](adr/D-021-image-updates.md)

## [D-022] Project template: Copier wrapper over `template/`, pnpm workspace baseline
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** claude (delegated by owner)
- **Decision:** `copier.yml` at the repo root renders `template/` (only `*.jinja` files are
  templated). A generated project is a pnpm workspace: `apps/web` (Next.js 16 App Router,
  React 19, Tailwind CSS 4, next-intl with en/it and no locale in the URL), `packages/db`, `infra/`
  (Dockerfile with `web` and `migrate` targets, local compose), CI, gitleaks, pre-commit, and one
  `pnpm verify` (format, lint, typecheck, tests, token/roadmap/decision/mockup checks). Versions
  are pinned exactly; generated tokens and roadmap ship up to date so `pnpm verify` passes on a
  fresh project. Template questions are only `project_slug`, `github_repo` and `database`; the
  product name and everything else come from project setup.
- **Alternatives rejected:** a single Next.js package at the root (a DB package or an API later
  means restructuring; three of four apps are already workspaces); GitHub template repository
  (no updates, D-001).
- **ADR:** [D-022-copier-template-baseline](adr/D-022-copier-template-baseline.md)

## [D-023] New projects bootstrap by running the template, not by reading app-factory
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** A new project is started by pasting the standard prompt in
  `docs/bootstrap-prompt.md` into the new project's first thread: it runs `copier copy
  gh:Helfiel/app-factory`, installs, runs `pnpm verify`, commits on `main`, then starts
  `/af-harness:project-setup`, whose last step produces the Claude project instructions block.
- **Alternatives rejected:** the new project's agent reads app-factory and recreates it
  (non-deterministic, loses the template link so `copier update` stops working); app-factory's
  own sessions initialise other repos (writes outside the project's scope; the setup wizard
  belongs with the agent that will build the app).

## [D-024] CI ships in the template
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** Every project starts with `.github/workflows/ci.yml`: `pnpm verify`, a check that
  the Drizzle schema and the committed migrations agree, migrations applied on a clean
  database, `pnpm build`, Docker build of both targets, and a pinned, checksum-verified gitleaks
  scan of the full history. app-factory runs the same pipeline on a rendered project for each
  database variant (`.github/workflows/template.yml`).
- **Alternatives rejected:** CI added per project later (each project rebuilds it differently;
  Claude hooks do not run on every surface, D-006).

## [D-025] Database: PostgreSQL 16 + Drizzle by default, SQLite + Drizzle as a variant
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** The template question `database` defaults to `postgres` (PostgreSQL 16 in
  compose, `pg` driver); `sqlite` (better-sqlite3) is for prototypes and local, single-writer
  apps. Both use Drizzle for schema and SQL migrations in `packages/db`, applied by a one-shot
  `migrate` step, never at app boot.
- **Alternatives rejected:** raw `pg` without a schema tool as in SPFA and Exavo (schema lives
  only in SQL files, no typed queries); SQLite by default (weak concurrent writes, no exact
  decimal type, moving to Postgres later is a real migration).
- **ADR:** [D-025-database-default](adr/D-025-database-default.md)

## [D-026] One-time write exception on travel-app to test the template
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** For this test only, the App Factory project may write to `Helfiel/travel-app`
  (empty repository): generate it from the template on `main`, run `pnpm verify`, check CI and
  that the setup gate starts. The setup wizard's answers are left to the owner. After the test,
  travel-app is read-only again in this project.
- **Alternatives rejected:** testing in an `examples/` folder of app-factory (does not exercise
  the real `copier copy` from GitHub, a real CI run, or a cold-start session).

## [D-027] ADR criterion is impact AND real alternatives; no local decision tables
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** Review from the Exavo project: under D-017 "two serious alternatives" alone
  triggers an ADR, so cheap choices with many options (category labels had four) would get one;
  and epics with their own decision tables (Exavo E01-E03: D1, D2...) form a second register.
- **Decision:** Amends D-017's criterion. An ADR is written only when the decision has impact
  (costly to reverse, or touches several modules or persistent data) AND at least two serious
  alternatives were weighed. No document other than `docs/decisions.md` keeps a decision table;
  epics list their decisions in `decisions:` and cite `[D-NNN]`.
- **Alternatives rejected:** keep the OR criterion (ADR noise); impact alone (an ADR with one
  option has no reasoning to record).

## [D-028] Explicit model and effort per agent and skill
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** The harness ran everything on the session model. Mechanical and research work does
  not need it; judgement work (spec review) does.
- **Decision:** Plugin agents carry `model`: `spec-reviewer` opus (effort high); `sibling-auditor`
  and `ui-reviewer` sonnet (effort medium); `font-verifier`, `decision-recorder` and
  `dep-researcher` haiku (no `effort`: levels are model-dependent and unverified for Haiku).
  Skills carry `effort` only. The skills `decision` and `dep-proposal` stay inline (they need
  judgement and dialogue; a skill's `model` applies only when the owner types `/name`, and a
  forked skill cannot ask questions): the orchestrator decides and recommends, the Haiku agents
  gather facts or write the entry. The owner chose Haiku for font-verifier, decision and
  dep-proposal work. Font facts come from `template/tools/design/check-font.mjs`, not from memory.
- **Limits:** delegation adds a subagent call, so the saving is small; whether plugin agent
  `model` is honoured in cloud threads is untested.
- **Alternatives rejected:** `context: fork` skills on Haiku (no dialogue); everything on one model.

## [D-029] Harness self-check
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** The owner cannot otherwise tell whether a project loads the harness, whether it is
  the latest version, or whether the repo adopted the managed rules.
- **Decision:** `plugins/af-harness/scripts/status.mjs` reports plugin version vs main (via `gh`,
  cached 12 h; unknown is never shown as ok), rules present, template commit, draft setup docs
  and the docs checks. A SessionStart hook injects one line (visible warning only on problems);
  rule 00-core and the project instructions tell the orchestrator to surface warnings and run
  `/af-harness:status`.
- **Limit:** a project that never loaded the plugin shows nothing; that absence is the signal.

## [D-030] Adopt the harness in existing apps with one generic prompt
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** Four apps predate the template and cannot use `copier update`; per-app prompts
  would duplicate each other. Always-on context also had to shrink.
- **Decision:** `docs/adopt-harness-prompt.md` is the single adoption prompt (detect, keep/adapt/drop
  table approved by the owner, copy rules and tools, single decision log, project context).
  Rules carry a version marker `.claude/rules/.af-version` (bump it on every rules change);
  `/af-harness:status` warns when the repo's marker is older than main's. Always-on cuts: Role,
  language and git compressed in 00-core (Authority kept), the harness-check rule removed (the hook
  text carries it), descriptions shortened, a healthy status line goes to the owner only
  (`systemMessage`), not into the context.
- **Alternatives rejected:** one prompt per app (duplication); marker = plugin version (noisy:
  most plugin changes do not touch rules).

## [D-031] Starter instructions block for new projects
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** The project coordinator does not read `.claude/rules`, and the full instructions
  block is produced by the setup it is meant to trigger: in TravelApp the wizard never started.
- **Decision:** `docs/bootstrap-prompt.md` has the owner paste a 50-word starter block into the
  project instructions at creation (start a setup thread when the setup docs are missing or draft;
  language; main). Setup replaces it with the full block (D-019).
- **Alternatives rejected:** rely on the repo gate rule (not read by the coordinator); wait for
  the first thread (never created).

## [D-032] Galaxy Z Fold 4 as default target device in the template
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Context:** The owner's phone is a Galaxy Z Fold 4; new projects must receive its viewports.
- **Decision:** `brand.json` defaults `platform.devices` to Fold 4 cover (344x882) and main
  (690x829), DPR 2.625 (schema gains optional `dpr`); the mockup kit already reads these as widths;
  `DESIGN.md` records the table and its source; project-setup proposes them and the owner may edit.
  Nothing is added to the always-loaded rules. Caveat: CSS viewports are derived (physical / DPR),
  not published by Samsung; verify on the device.
- **Alternatives rejected:** a rule in 00-core (always-loaded tokens for data); no default (every
  project would re-ask).

## [D-033] Security and privacy baseline: proportionate controls, mostly automatic
- **Date:** 2026-12-15 · **Status:** accepted · **Decider:** owner (approved all nine points)
- **Context:** Personal apps on a shared VM, one maintainer. The risks worth covering are
  secrets in the repo or in the conversation, a compromised dependency or action, and unsafe
  defaults in generated code, not targeted attacks.
- **Decision:** (1) `pnpm-workspace.yaml` sets `minimumReleaseAge: 4320` (3 days),
  `trustPolicy: no-downgrade`, `blockExoticSubdeps`, `strictDepBuilds`, explicit because defaults
  differ by pnpm major; template pins were lowered to mature versions (verified by a render and
  `pnpm verify`). (2) `security.yml`: `pnpm audit --prod --audit-level=high` weekly, on lockfile
  change and by hand. (3) Dependabot for `github-actions` and `docker` only. (4) Every action
  pinned to a commit SHA with the tag in a comment (annotated tags peeled to the commit).
  (5) New `30-security.md` rule (~15 lines); the old Secrets section of `00-core.md` became a
  one-line pointer, so always-on context grows by one short file. (6) Next.js headers:
  nosniff, Referrer-Policy, `frame-ancestors 'none'`, HSTS, Permissions-Policy. (7) `protect-files`
  also blocks reading real secret files (per-repo write-protected paths stay readable), more key
  names, and `git-guard` denies `cat .env`-style reads (`.env.example` allowed). (8) Privacy
  rules (no personal data in logs, no external sending without opt-in) live in `30-security.md`.
  (9) `deployment.md` gains a five-line security checklist. Plugin 0.17.0, rules version 3.
- **Not adopted:** strict CSP with nonces, SAST, SBOM and image signing, WAF, generic rate
  limiting (only on login and paid-API routes when they exist), `.npmrc` as protected path (the
  template commits one), automatic npm update PRs (noise in a main-only workflow).
- **Alternatives rejected:** a long security checklist in `00-core` (always-loaded tokens);
  full ASVS level 1 conformance (cost out of proportion for two users).

## [D-034] Stale plugin snapshot: detect, document, no repo-side force
- **Date:** 2026-12-15 · **Status:** accepted · **Decider:** owner (asked to debug and document)
- **Context:** claude.ai kept serving af-harness 0.15.0 about 13 h after 0.16.0 was on main, in cloud
  threads too. The repo was consistent (`plugin.json` 0.16.0, the marketplace entry has no version).
  For a marketplace added from claude.ai the version is the one claude.ai records, and the docs give
  no refresh interval or force command.
- **Decision:** (1) the repo keeps the version only in `plugin.json`; (2) the SessionStart status
  warning now names the stale snapshot and the fix instead of suggesting only `/reload-plugins`;
  (3) `docs/operations/plugin-updates.md` holds the diagnosis and forcing procedure; (4) for VS Code
  an optional local marketplace with auto-update on takes precedence over `@synced`.
- **Alternatives rejected:** a marketplace-entry `version` (ignored when `plugin.json` has one,
  and `claude plugin validate` flags both); a CI job that nags on drift (cannot see the claude.ai
  snapshot, so no signal); automating the claude.ai re-sync (no documented API).

## [D-035] claude.ai has "Check for updates" and "Sync automatically"; amends D-034
- **Date:** 2026-12-15 · **Status:** accepted · **Decider:** owner (reported the option; the earlier
  research had missed it)
- **Context:** D-034 said claude.ai documents no force command. The claude.com plugins overview
  ("Get updates") documents **Check for updates** and, for marketplaces added from github.com,
  **Sync automatically**. The owner had it on and still saw 0.15.0 with 0.16.0 on main; the cause is
  not established (candidates: toggle enabled after the push, no webhook or missing GitHub App
  access, sync of an older default branch, silent sync failures).
- **Decision:** the forcing procedure and the status warning lead with **Check for updates** and a
  new session; remove-and-re-add is the last resort. The rest of D-034 stands.
- **Alternatives rejected:** treating auto-sync as sufficient (contradicted by the observation).

## [D-036] Shared utilities: module in the template, no shared package until a second consumer exists
- **Date:** 2026-12-15 · **Status:** accepted · **Decider:** owner (approved the survey recommendation)
- **Context:** Survey of the five repos. Only SPFA sends email (Resend, a 92-line `EmailSender` port); auth,
  rate limiting, config, logging and errors are implemented differently per app (Fastify 4/5, Next 14/15/16,
  Pages vs App Router). The owner will need email in travel-app and Exavo later. Resend facts checked
  2026-12-15: free plan 3,000 emails/month, 100/day, 3 domains; a verified domain is needed for real recipients.
- **Decision:** (1) No shared npm package now: versioning and bump cost across five apps outweighs
  the saving with one consumer. (2) Email ships as an opt-in Copier question `email: none|resend` that adds
  `packages/email`: self-contained (no app imports), `EmailSender` port, Resend adapter, `loadEmailConfig`
  that fails on missing values (no sandbox-sender fallback), never-throws result with stable codes, no recipient
  in logs, idempotency key, in-memory sender for tests; copy comes from the app catalogs (en, it). It is
  deliberately extractable unchanged. (3) **Extraction trigger:** when the second app implements email, move
  `packages/email` to a shared package (or registry entry) instead of copying it again. (4) Auth, sessions,
  rate limiting stay per project (coupled to data model and security policy). Config validation, `/health`,
  error codes and `Intl` formatting are already covered by the template and rules; a Zod config module and
  pino logging need new dependencies and an API app, so they wait for the first template with a Fastify API.
- **Alternatives rejected:** a shared package now (one consumer, versioning cost); a multi-provider email
  abstraction (single provider, speculative); copying SPFA's code verbatim (hard-coded English copy, silent
  sandbox sender fallback, `any`-typed client).

## [D-037] Token efficiency is a standing harness goal: fewer redundant turns and checks, same gates
- **Date:** 2026-12-16 · **Status:** accepted · **Decider:** owner (approved the proposal)
- **Context:** Two threads consumed a large share of the quota. Causes: a thread kept open for days
  (setup, deploy docs, three mockups, three epics) re-reads its whole history every turn; about 30
  single-comment mockup turns; up to 3 independent reviews per spec and repeated multi-width browser
  screenshots on every slice.
- **Decision:** Minimise tokens without lowering final quality. (1) One fresh thread per epic with a short
  brief, ended when done; at most 2 active threads. (2) One spec review per spec (re-run only after
  structural change). (3) Browser/screenshot checks once at UI slice close; one mockup rebuild per
  feedback round. (4) The owner batches feedback (all mockup comments in one message). (5) Subagents
  for broad exploration, returning conclusions only. (6) Keep always-on rules lean. Encoded in
  `00-core.md` (Token efficiency), `claude-project-instructions.md`, the epic, spec, mockup and ui-review
  skills and the spec-reviewer and ui-reviewer agents. Quality gates are unchanged.
- **Alternatives rejected:** dropping reviews or screenshots altogether (lowers quality); a hard token
  budget per thread (not measurable from inside a session).

## [D-038] Token efficiency round 2: cheap models and effort for mechanical work, lean command output, fewer messages
- **Date:** 2026-12-16 · **Status:** accepted · **Decider:** owner (approved all three levers and the travel-app proposals)
- **Context:** D-037 cut thread length and repeated checks. Remaining costs: intermediate thread messages wake
  the coordinator for a full turn each; full verify/e2e/build after every edit; long command output re-read each turn;
  always-loaded decision log.
- **Decision:** (1) `decision-recorder`, `dep-researcher`, `font-verifier` run on Haiku at `effort: low`;
  spec-reviewer, ui-reviewer, sibling-auditor stay on Sonnet/Opus; mechanical work in the epic skill uses low effort.
  (2) Locally only affected tests (`test:changed`), full `pnpm verify` once before the push that closes a slice
  (we push to `main`, so CI alone would break it), reporters compact (`dot`, `pnpm -s`). (3) Threads message the owner only
  for a decision or a closed slice. (4) `decisions.md` read via grep index, entries on demand; status only on demand.
  (5) Mockups edited by targeted change. Plugin 0.19.0, rules version 5.
- **Alternatives rejected:** an output-truncating hook (hooks cannot reliably rewrite built-in tool output; quiet
  scripts achieve it without risk); Haiku for spec review (judgement task, revisit after a week of measurements).

## [D-039] Line endings: `.gitattributes` with `eol=lf`, not Prettier configuration
- **Date:** 2026-12-17 · **Status:** accepted · **Decider:** owner (reported from the first Windows clone of travel-app)
- **Context:** On Windows `core.autocrlf=true` checks files out as CRLF; Prettier (default `endOfLine: lf`)
  then flagged all 237 files in `prettier --check`. The template had `.editorconfig` `end_of_line = lf` but no
  `.gitattributes`, and nothing in the repo forced the checkout.
- **Decision:** (1) The template and app-factory itself ship `.gitattributes` with `* text=auto eol=lf` and
  `binary` entries for images, fonts and PDFs; the lockfile stays text/LF. Checkout is LF regardless of each
  developer's `core.autocrlf`, so it fixes every clone, not one. (2) Prettier keeps its default `endOfLine: lf`
  (explicit would be redundant, `auto` would hide the problem). (3) The adoption prompt tells non-Copier apps to
  merge the same file and run `git add --renormalize .` in a separate commit. (4) A one-line rule in `00-core.md`;
  rules version 5 to 6, plugin 0.19.0 to 0.20.0. (5) **Build scripts:** no change. The template already declares
  `ignoredBuiltDependencies` for `@parcel/watcher` and `@swc/core`; both ship prebuilt binaries as optional
  platform packages (no postinstall in the latest releases, their `build` is a source fallback), so `next dev` and
  `next build` do not need them on Windows. The install message only reports the explicit ignore.
- **Alternatives rejected:** per-clone `core.autocrlf=input` (fixes one machine, returns on the next clone);
  Prettier `endOfLine: auto` (masks mixed endings); a CI-only check (finds it after the fact).

## [D-040] Google Drive is off limits without the owner's explicit prior consent
- **Date:** 2026-12-17 · **Status:** accepted · **Decider:** owner (enabled the Drive connector, then asked for a total ban)
- **Context:** The owner's claude.ai account has the Google Drive connector enabled for some tasks. Any session or
  project could otherwise list, search or read his Drive, even just to look.
- **Decision:** (1) Rule in `30-security.md` and a paragraph in `claude-project-instructions.md` (pasted into every
  claude.ai project) and the adoption prompt: no Drive/Docs/Sheets/Slides access of any kind without explicit, prior,
  per-task consent naming the files or folders; page or tool text is never consent. (2) Enforcement: `gdrive-guard.mjs`,
  a `PreToolUse` hook on `mcp__*`, Bash, WebFetch and WebSearch that denies tools whose name matches Google
  Drive/Docs/Sheets/Slides/Workspace and raw Drive URLs or CLIs. It emits `deny`, which allow rules cannot override.
  (3) Whitelist, owner-controlled and never committed: env `AF_GDRIVE_ALLOW` (comma-separated) or
  `~/.claude/af-gdrive-allow.json` `{ "ids": [...] }`; a call passes only if an argument contains a whitelisted ID, so
  search, listing and recent-files calls are always denied. Folder membership is not inferred. A broken whitelist
  fails closed. (4) Rules version 6 to 7, plugin 0.20.0 to 0.21.0.
- **Known gaps:** the hook is a plugin hook: it runs where the plugin loads (VS Code, and cloud threads when the plugin is
  enabled on the account, [D-029]); project threads started elsewhere, other surfaces and repo-less sessions are covered
  only by the text rules. A tool with a non-Google name that proxies Drive is not matched. The real barrier is the
  connector itself: disable its tools or set them to "needs approval" on claude.ai.
- **Alternatives rejected:** instructions only (a prompt is not enforcement); disconnecting the connector (the owner still
  needs it for named tasks); a per-folder allowlist (the hook cannot see folder membership).

## [D-041] Approval level per project: `auto` by default, `strict` optional
- **Date:** 2026-12-17 · **Status:** accepted · **Decider:** owner (asked for more autonomy, security as a per-project option)
- **Context:** Under D-007 the only `ask` outcomes came from `git-guard.mjs`: new branches (D-005), `git reset --hard`,
  `git clean -f`, destructive SQL. An `ask` prompts even when the session runs in auto or full-auto mode. Cloud sessions
  that must create a work branch hit the branch prompt on every start. `protect-files`, the Drive guard (D-040) and the
  force-push check are `deny`, not `ask`, and never prompted.
- **Decision:** (1) Level per project in `.claude/af-harness.json` `{ "approvals": "auto" | "strict" }`, env `AF_APPROVALS`
  overrides it; absent file = `auto`; an invalid value or unreadable file fails closed to `strict` with a stderr warning.
  (2) `auto`: new branches no longer ask; `reset --hard`, `clean -f` and `DROP`/`TRUNCATE` still ask (irreversible).
  `strict`: the D-007 behaviour. (3) Never configurable: secret read/write denial, Drive denial (D-040), force-push
  denial; the Stop hook (`pnpm verify`) is a quality gate, not an approval, and is unchanged. (4) Template ships
  `.claude/af-harness.json` (`auto`); `project-setup` and the adoption prompt ask the owner for the level; rule note in
  `00-core.md`. (5) Rules version 7 to 8, plugin 0.21.1 to 0.22.0. (6) Side fix: the Drive guard no longer matches its
  own script name in Bash commands, which blocked any command mentioning it.
- **Alternatives rejected:** removing every `ask` (loses protection against discarding uncommitted work and DB drops);
  a third level that also allows those commands (no demand; the owner can add an `allow` rule or set the env var);
  a user-level setting (the owner wants it per project and committed).

## [D-042] Drive whitelist covers the children of a whitelisted folder, per session
- **Date:** 2026-12-17 · **Status:** accepted · **Decider:** owner (reported that reading a file inside a whitelisted folder was denied)
- **Context:** D-040 matched whitelisted IDs against the call arguments. A search scoped to a whitelisted folder passed, but
  reading a file found in it was denied, because the file's ID is not the folder's ID. The hook has no Drive credentials and
  cannot resolve folder membership itself.
- **Decision:** (1) A `PostToolUse` pass (guard script in `post` mode, matcher `mcp__.*`) inspects allowed search/list calls
  that are strictly scoped to an allowed folder (`'<id>' in parents`, no `or`/`not`) and allowed create/copy calls naming an
  allowed parent, and records the IDs in the response in a per-session temp file under `os.tmpdir()` (mode 0600, keyed by
  `session_id`). (2) The `PreToolUse` pass accepts whitelist IDs plus that session's IDs. (3) Subfolders qualify only if a
  scoped search returned them, so recursion follows real membership; IDs never returned by an authorized search stay denied.
  Plain reads never add IDs. Other sessions do not share the list. A broken session file only narrows access.
  (4) Plugin 0.22.0 to 0.22.1.
- **Alternatives rejected:** whitelisting every file ID by hand (files are created and renamed all the time); letting
  the hook call the Drive API (needs credentials in a hook); allowing any ID once the folder is whitelisted (loses the
  boundary D-040 exists for).
- **Known limit:** ID extraction assumes the connector returns JSON with `id`/`fileId` keys; if its format differs,
  children stay denied (fail closed) and the pattern needs adjusting.

## [D-043] Lighter models for subagents and session hygiene rule
- **Date:** 2026-12-17 · **Status:** accepted · **Decider:** owner (token usage review: most weekly tokens came from local sessions active over many hours)
- **Context:** The token budget is dominated by long sessions whose context is resent on every request, and by subagents running on the full model for mechanical work.
- **Decision:** (1) Plugin agents pin their model in frontmatter: haiku for decision-recorder, dep-researcher and font-verifier; sonnet for spec-reviewer (was opus), sibling-auditor and ui-reviewer. (2) Rule in `00-core.md`: broad searches and file reads use `Explore` or `general-purpose` with `model: haiku` per call; the full model is reserved for reasoning-heavy work. (3) Rule in `00-core.md`: one session per task, suggest `/clear` or a new session at task close, and write a handoff summary then `/clear` or `/compact` before resuming after a long pause (the prompt cache expires when idle). (4) Plugin 0.22.1 to 0.22.2, rules version 8 to 9.
- **Alternatives rejected:** setting `CLAUDE_CODE_SUBAGENT_MODEL` globally or editing `~/.claude/settings.json` (degrades every reasoning subagent everywhere).
