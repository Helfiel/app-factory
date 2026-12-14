# app-factory

Shared foundation for Alessandro's applications: one place for the agent harness, the project
template, shared configuration and UI building blocks. Status: **draft, harness first.**

| Layer | Folder | Distributed by | Updated in consumer repos by |
|---|---|---|---|
| Claude harness (skills, hooks, agents) | `plugins/af-harness/` | Claude Code plugin marketplace (`.claude-plugin/marketplace.json`) | automatic plugin update |
| Base agent rules (`.claude/rules/`) | `template/.claude/rules/` | Copier template | `copier update` |
| Project template (CI, Docker, docs skeleton) | `template/` | Copier | `copier update` |
| Config packages (tsconfig, eslint, prettier, vitest) | `packages/` (planned) | GitHub Packages | Renovate |
| UI components and token schema | `registry/` (planned) | shadcn registry (private GitHub) | `shadcn add` |

Template baseline for new projects (decided 2026-12-14): Next.js 16 App Router, Tailwind CSS 4.
Existing apps are not forced to migrate.

Why rules are not in the plugin: Claude Code does not load a `CLAUDE.md` from a plugin, so
always-on principles live in each repo's `.claude/rules/` (copied by the template), while
procedures (skills) and enforcement (hooks) live in the plugin.

## Install the harness in a repo

```
/plugin install af-harness --marketplace Helfiel/app-factory
```

Or declare it in the repo's `.claude/settings.json` so every session gets it:

```json
{
  "extraKnownMarketplaces": {
    "helfiel-app-factory": { "source": { "source": "github", "repo": "Helfiel/app-factory" } }
  },
  "enabledPlugins": { "af-harness@helfiel-app-factory": true }
}
```

Extra protected paths per repo: `.claude/protected-paths.json` → `{ "patterns": ["data/raw/**"] }`.

## Tests

```
node --test plugins/af-harness/tests/protect-files.test.mjs
claude plugin validate .
```
