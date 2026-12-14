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
