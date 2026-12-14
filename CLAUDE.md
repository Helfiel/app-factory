# CLAUDE.md — app-factory

Shared foundation for the owner's applications: the Claude harness (plugin), the Copier
project template, shared config packages and the UI registry. See `README.md` for the layers.

@template/.claude/rules/00-core.md

## This repo
- The rules above apply to this repo too (it eats its own cooking).
- Decisions: `docs/decisions.md`. Read it before changing the structure or a distribution
  mechanism.
- Harness tests: `node --test "tests/*.test.mjs" "plugins/af-harness/tests/*.test.mjs"` and `claude plugin validate .`
  must pass before every push.
- Hooks and scripts are Node (`.mjs`, no dependencies) so they run unchanged on Windows
  (VS Code) and Linux (cloud sessions). No bash or PowerShell in the harness.
- Every change to a skill, rule or hook bumps `plugins/af-harness/.claude-plugin/plugin.json`
  `version` (semver) so consumers receive the update.
