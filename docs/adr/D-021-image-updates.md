# [D-021] Image updates: SHA tags, a moving `prod` tag, maintained watchtower fork

- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Log entry:** `docs/decisions.md` [D-021]

## Context
SPFA deploys by pushing images tagged `:latest` to GHCR; `containrrr/watchtower` on the VM pulls
them every 5 minutes. The owner likes the comfort (push and forget) and is not an image
specialist. Three problems:
- `containrrr/watchtower` was archived on 2025-12-17 (no further fixes, security included).
- `:latest` keeps no record of which build runs, so there is no real rollback.
- A red CI build leaves production on the previous image while git shows the new commit, and
  nothing reports it (SPFA TS-026).

## Options considered
1. **Keep watchtower on `:latest`:** no work. Unmaintained, no rollback, silent failures.
2. **CI deploys over SSH with a deploy key:** explicit and immediate. It puts a credential for
   the VM in GitHub, opens SSH to runners and adds moving parts.
3. **What's Up Docker:** maintained, web UI, 30+ notifiers, compose triggers. More than needed,
   and it does not solve rollback or silent failures by itself.
4. **SHA tags + a moving `prod` tag + the maintained watchtower fork (chosen):** pull-based like
   today, nothing inbound on the VM, and every state is a known SHA.

## Decision
Option 4:
- CI tags images with the commit SHA. After CI is green on `main`, it moves `prod` to that SHA.
- `nickfedor/watchtower` (fork of the original, releases through Dec 2026) follows `:prod`.
- A manual Rollback workflow re-points `prod` at an earlier SHA.
- When `PROD_URL` is set, a post-deploy job polls `/health` until it reports the SHA, and fails
  otherwise.

Files: template `release.yml`, `rollback.yml`, `infra/docker-compose.prod.yml`; the shared stack
on the VM is described in `docs/infrastructure.md`.

## Consequences
- Push-and-forget stays. Rollback is one button. A failed deploy turns CI red.
- Migrations must be expand/contract: watchtower updates `web` and `migrate` independently, and a
  rollback runs old code on the newer schema.
- Deploy latency is up to one poll interval (300 s) plus restart time.
- The fork is a single-maintainer project: if it stalls, the fallback is option 2 or 3, with no
  change to tags or workflows.

## Revisit when
The fork has had no release for 6 months, or an app needs zero-downtime or multi-host deploys.
