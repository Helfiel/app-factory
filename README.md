# app-factory

Shared foundation for Alessandro's applications: one place for the agent harness, the project
template, shared configuration and UI building blocks. Status: **draft, harness first.**

| Layer | Folder | Distributed by | Updated in consumer repos by |
|---|---|---|---|
| Claude harness (skills, hooks, agents) | `plugins/af-harness/` | Claude Code plugin marketplace, enabled on the claude.ai account (reaches VS Code and cloud) | plugin version bump |
| Base agent rules (`.claude/rules/`) | `template/.claude/rules/` | Copier template | `copier update` |
| Project template (CI, Docker, docs skeleton) | `template/` | Copier | `copier update` |
| Config packages (tsconfig, eslint, prettier, vitest) | `packages/` (planned) | GitHub Packages | Renovate |
| UI components and token schema | `registry/` (planned) | shadcn registry (private GitHub) | `shadcn add` |

Template baseline for new projects (decided 2026-12-14): Next.js 16 App Router, Tailwind CSS 4.
Existing apps are not forced to migrate.

## Start a new project

Paste the prompt in [`docs/bootstrap-prompt.md`](docs/bootstrap-prompt.md) into the first thread
Existing apps not generated from the template: [`docs/adopt-harness-prompt.md`](docs/adopt-harness-prompt.md) ([D-030]).
of the new project ([D-023]). It runs the template with Copier, verifies and commits on `main`,
then starts `/af-harness:project-setup`, which ends by producing the Claude project instructions.

```
uvx --from "copier>=9.4,<10" copier copy gh:Helfiel/app-factory <dir>   # new project
uvx --from "copier>=9.4,<10" copier update                              # inside a project
```

`copier.yml` asks only `project_slug`, `github_repo` and `database` (`postgres` default, `sqlite`
variant, [D-025]). A generated project is a pnpm workspace ([D-022]): `apps/web` (Next.js 16,
React 19, Tailwind 4, next-intl en/it), `packages/db` (Drizzle schema, migrations, migrate
script), `infra/` (Dockerfile targets `web` and `migrate`, local compose), CI with gitleaks
([D-024]), pre-commit, and `pnpm verify`. `.github/workflows/template.yml` renders and verifies
both database variants on every push.

Why rules are not in the plugin: Claude Code does not load a `CLAUDE.md` from a plugin, so
always-on principles live in each repo's `.claude/rules/` (copied by the template), while
procedures (skills) and enforcement (hooks) live in the plugin.

## Design baseline and onboarding

- `template/.claude/rules/10-ui.md`: base UI/UX rules (loaded only when UI files are touched).
- `template/.claude/rules/05-project-setup.md`: blocks feature work until setup is done.
- `template/.claude/rules/30-security.md`: security and privacy baseline ([D-033]); CI audit, Dependabot, SHA-pinned actions and pnpm supply-chain settings ship in the template.
- `template/docs/product/brief.md`, `template/docs/design/brand.json` (+ schema), `DESIGN.md`:
  what `/af-harness:project-setup` fills in (scope → brand → UX).
- `template/tools/design/build-tokens.mjs`: `brand.json` → Tailwind 4 tokens, WCAG contrast check.
- `/af-harness:ui-review`: conformance gate for every UI slice.
- Mockups: `template/docs/design/mockups/{src,kit}` + `template/tools/design/build-mockups.mjs`
  (standalone pages with tokens inlined, review bar for theme/width/state/AC overlay),
  skill `/af-harness:mockup` ([D-015]).

## Roadmap and requirements

- `template/docs/product/claude-project-instructions.md`: block that setup fills and the owner
  pastes into the claude.ai Project instructions, so the coordinator follows the advisor role,
  language and git rules too ([D-019]).
- `docs/infrastructure.md`: the owner's shared production setup and planned infrastructure
  work (one DDNS host with a subdomain per app, image updates [D-021]).
- `template/docs/operations/deployment.md`: production context (OCI ARM64 VM, shared Caddy,
  subdomain per app, SHA-pinned images, backups that count only once restored) so every
  session sees where the app will run ([D-020]).
- `template/docs/product/story-map.md`: outcomes, user journeys (one mockup page each) and
  releases with Now/Next/Later horizons; an epic is one journey x release cell ([D-016]).
- `template/docs/epics/_TEMPLATE.md`: one file per epic, status only in its front matter.
- `template/tools/roadmap/build-roadmap.mjs`: generates `docs/ROADMAP.md` (story-map matrix,
  dependency graph, work order); `--check` also fails on untraced acceptance criteria and on
  epics outside the story map's rules.
- `template/docs/decisions.md` + `template/docs/adr/_TEMPLATE.md`: one decision log; important
  decisions add an ADR linked from their entry; `template/tools/decisions/check-decisions.mjs`
  keeps them aligned ([D-017]).
- `template/.claude/rules/20-planning.md`, skills `/af-harness:roadmap`, `/af-harness:spec` and `/af-harness:epic`,
  agent `af-harness:spec-reviewer`.

## Install the harness

Once, on the claude.ai account: claude.ai/customize/plugins → add marketplace
`Helfiel/app-factory` → enable `af-harness`. It then loads in cloud sessions and syncs to
local terminal and VS Code sessions (`af-harness@synced`). Rationale: `docs/decisions.md` [D-006].

Local-only alternative: `/plugin install af-harness --marketplace Helfiel/app-factory`.
If the loaded version stays behind `main` (update the marketplace via "Check for updates", not only the plugin): `docs/operations/plugin-updates.md` ([D-034]).

## Agents and models ([D-028])

| Agent | Model | Job |
|---|---|---|
| `spec-reviewer` | opus, high | fresh-context spec review |
| `sibling-auditor`, `ui-reviewer` | sonnet, medium | sibling search; UI review |
| `font-verifier`, `decision-recorder`, `dep-researcher` | haiku | font facts via `tools/design/check-font.mjs`; log entry writing; dependency facts |

`/af-harness:status` runs the self-check on demand.

## Harness hooks (Node, cross-platform)

| Level | Hook | Does |
|---|---|---|
| Block | `PreToolUse` Write/Edit → `protect-files.mjs` | refuses edits to `.env*`, keys, and repo-listed protected paths |
| Block | `PreToolUse` Bash → `git-guard.mjs` | refuses force pushes |
| Record | `PostToolUse` mcp__* → the Drive guard in `post` mode | stores IDs returned by folder-scoped search/list/create calls in a per-session temp allowlist ([D-042]) |
| Confirm | `PreToolUse` Bash → `git-guard.mjs` | asks before `reset --hard`, `clean -f`, `DROP`/`TRUNCATE` (always) and new branches (only at approvals `strict`, [D-041]) |
| Block | `PreToolUse` mcp__*, Bash, WebFetch, WebSearch → `gdrive-guard.mjs` | refuses Google Drive/Docs/Sheets/Slides tools and URLs unless the owner whitelisted the file or folder ID ([D-040]); files returned by a search scoped to a whitelisted folder are allowed for that session only ([D-042]) |
| Fix | `PostToolUse` Write/Edit → `format-file.mjs` | runs the repo's own Prettier; feeds errors back to Claude |
| Inform | `SessionStart` → `status.mjs --brief` | one line: plugin version vs main, rules, setup state; visible warning on problems ([D-029]) |
| Fix | `Stop` → `session-state.mjs` | if the session changed the repo, runs `pnpm verify`; blocks finishing on failure |

Claude hooks are fast feedback, not a guarantee (they do not run on every surface): anything
that must never happen is enforced again by pre-commit and CI ([D-006], [D-007]).

Approvals level per project ([D-041]): `.claude/af-harness.json` → `{ "approvals": "auto" | "strict" }`,
overridden by the env var `AF_APPROVALS`. `auto` is the default (no prompt except irreversible destructive
commands); `strict` also asks before new branches. Secrets, Google Drive and force pushes are denied at every level.

Extra protected paths per repo: `.claude/protected-paths.json` → `{ "patterns": ["data/raw/**"] }`.

## Tests

```
node --test "tests/*.test.mjs" "plugins/af-harness/tests/*.test.mjs"
# template: render it and run pnpm verify (what template.yml does in CI)
uvx --from "copier>=9.4,<10" copier copy --defaults --vcs-ref HEAD --data project_slug=demo-app . /tmp/demo-app
node template/tools/decisions/check-decisions.mjs
claude plugin validate .
```
