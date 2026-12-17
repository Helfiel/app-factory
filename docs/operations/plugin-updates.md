# Keeping the af-harness plugin current

Facts verified in the Claude Code docs on 2026-12-15 (re-verify, they move): plugin loading
reference ("Versions and updates", "Plugins synced from claude.ai"), install guide ("Keep plugins
updated"), marketplace hosting guide ("Keep users up to date").

## How a version reaches a session

- The version is `plugin.json` `version`, then the marketplace entry `version`. The marketplace entry
  here has none on purpose (a test enforces it). Bump `plugin.json` on every plugin change.
- Cloud threads and VS Code/terminal (as `af-harness@synced`) get the plugin from the claude.ai
  account. For a marketplace added from claude.ai, the version is the one claude.ai records for the
  plugin. A marketplace you added yourself from github.com has a **Check for updates** button and a
  **Sync automatically** toggle (claude.com/docs/plugins/overview, "Get updates"). The docs give no
  interval and no mechanism for a self-added marketplace; for an organization-synced one, automatic
  sync runs on each push to the default branch through a webhook the app creates.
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

- **Cloud and synced (primary), verified by the owner 2026-12-17:** updating the plugin alone is NOT
  enough. On claude.ai open Customize > Plugins, open the `Helfiel/app-factory` **marketplace** and
  select **Check for updates** on the marketplace first; only then does the plugin move to the new
  version. Then start a NEW thread (running threads keep the old copy). Confirm the version on the
  plugin page and in the first status line. If it still shows the old version: check the marketplace
  page for a last-synced time or error, check that the Claude GitHub App has access to the
  repository, and as last resort remove the marketplace and add it again.
- Observed 2026-12-15: with **Sync automatically** reported on, claude.ai still showed 0.15.0 while
  main had 0.16.0. The cause is not established (see D-035); do not assume auto-sync alone is enough: always update the marketplace, not only the plugin.
- **VS Code / terminal:** `claude plugin marketplace update helfiel-app-factory`, then
  `claude plugin update af-harness@helfiel-app-factory`, then `/reload-plugins`. For this to track
  `main` without manual steps, add the marketplace locally and turn auto-update on under
  `/plugin` > Marketplaces; the local copy takes precedence over `@synced`.
- Never bump `version` to "force" a refresh if `main` already has the new number: the snapshot, not
  the number, is stale.

## After a release

Bump once, push, run **Check for updates** on the marketplace (not only the plugin), open a new session, read the status line. If it shows the old version, run the
forcing steps above before relying on new skills, rules or hooks.
