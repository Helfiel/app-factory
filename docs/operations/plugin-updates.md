# Keeping the af-harness plugin current

Facts verified in the Claude Code docs on 2026-12-15 (re-verify, they move): plugin loading
reference ("Versions and updates", "Plugins synced from claude.ai"), install guide ("Keep plugins
updated"), marketplace hosting guide ("Keep users up to date").

## How a version reaches a session

- The version is `plugin.json` `version`, then the marketplace entry `version`. The marketplace entry
  here has none on purpose (a test enforces it). Bump `plugin.json` on every plugin change.
- Cloud threads and VS Code/terminal (as `af-harness@synced`) get the plugin from the claude.ai
  account. For a marketplace added from claude.ai, the version is the one claude.ai records; the
  docs state no refresh interval and no force command.
- A marketplace added locally (`/plugin marketplace add Helfiel/app-factory`) is separate:
  auto-update is OFF by default for it, and a local copy wins over `@synced` on a name clash.

## Detect

The SessionStart hook (`scripts/status.mjs`) and `/af-harness:status` compare the loaded version with
`plugin.json` on `main` and warn `plugin outdated`. No warning with "latest version unknown" means
the check could not reach GitHub: do not read it as up to date.

## Diagnose (repo side first)

1. `git show origin/main:plugins/af-harness/.claude-plugin/plugin.json | grep version`
2. `.claude-plugin/marketplace.json` must have no `version` on the plugin entry.
3. If both are right, the repo is fine and the snapshot is stale (this happened 2026-12-14 and
   2026-12-15: main 0.16.0, claude.ai 0.15.0 after ~13 h).

## Force the update

- **Cloud and synced (primary):** on claude.ai open Plugin, remove the `Helfiel/app-factory`
  marketplace and add it again, enable `af-harness`, then start a NEW thread (running threads keep
  the old copy). Confirm the version shown on the plugin page and in the first status line.
  OPEN: whether a cheaper "refresh" action exists in the UI is unverified.
- **VS Code / terminal:** `claude plugin marketplace update helfiel-app-factory`, then
  `claude plugin update af-harness@helfiel-app-factory`, then `/reload-plugins`. For this to track
  `main` without manual steps, add the marketplace locally and turn auto-update on under
  `/plugin` > Marketplaces; the local copy takes precedence over `@synced`.
- Never bump `version` to "force" a refresh if `main` already has the new number: the snapshot, not
  the number, is stale.

## After a release

Bump once, push, open a new session, read the status line. If it shows the old version, run the
forcing steps above before relying on new skills, rules or hooks.
