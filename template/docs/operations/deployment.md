---
status: draft
---
# Production deployment (context)

> Context for every session: where and how this app runs in production, so that design and
> code choices fit the target from the first commit (D-020). Filled during
> `/af-harness:project-setup` (phase 3) and kept current in the same commit as any change to
> compose files, CI images or server layout. This file describes; the versioned compose file
> and CI workflow define. If they disagree, they win and this file is stale.
> Claude never acts on production by itself: deploys, server commands and anything
> irreversible need the owner's explicit go (core rules).

## Target (owner's standard, from SPFA and Exavo E32)
| Item | Value for this app |
|---|---|
| Host | Oracle Cloud (OCI) Always Free VM, **ARM64** (Ampere), shared by the owner's apps |
| Runtime | Docker Compose; versioned `docker-compose.prod.yml` in the repo is the topology's source of truth |
| Public entry | One shared Caddy instance (automatic TLS) for all apps on the VM; one site block per app |
| Address | One subdomain per app (separate origin: cookies, passkeys, storage never shared); never path-based routing |
| Exposure | Only Caddy on 80/443; app, API and database bind to `127.0.0.1` or the internal Docker network; SSH key-only |
| Request path | browser → Caddy → web (Next.js) → `/api/*` same-origin to the API; the browser never calls the API cross-origin |
| Images | Built in CI on a **native arm64 runner** (no QEMU emulation: it hung SPFA builds for hours), pushed to GHCR |
| Database | Postgres in its own container, data on a host volume (a dedicated server makes it the default); the app connects as a non-superuser role |
| Migrations | A one-shot `migrate` service runs before the API starts; the API never alters schema at boot |
| Health | `/health` liveness; `/health/ready` checks the DB and pending migrations; compose health checks on every service |
| Subdomain | `<app>.<host>.ddnsgeek.com` on the shared DDNS host (app-factory `docs/infrastructure.md`) — fill in at setup |
| Shares the VM with | <list the other apps and their subdomains> |

## Secrets and server-local files
- Live only on the server, never committed: the env file (mode 600, outside the deploy
  directory), the Caddyfile site block, the database volume, private keys (mounted read-only).
- Docker Compose `env_file` interpolates `$`: a value containing `$` (bcrypt hashes) must be
  written as `$$` in the server env file, while Node's `--env-file` locally reads it raw. Verify
  with `docker compose exec <service> printenv <VAR>`. (SPFA lost logins to this.)
- No secret in images, build args or compose files; `docker history` must show none.

## Deploy, verify, roll back
- Images are tagged with the commit SHA. Production follows the `prod` tag, which always points
  at a known SHA, so a rollback is "point `prod` at the previous SHA".
- Verify a deploy by its **effect in production** (a version endpoint, a schema value, a log
  line), never by the push: in SPFA a red CI build silently left production on the old image
  while git showed the new commit.
- Compose or infrastructure changes are applied on the server by a deploy script
  (`git fetch && git reset --hard origin/main`, `compose pull`, `up -d --remove-orphans`, image
  prune); image-only updates follow the update mechanism below.
- Image updates (app-factory D-021):
  - `.github/workflows/release.yml`: after CI is green on `main`, builds arm64 images, pushes
    them to GHCR tagged with the SHA and moves `prod` to it; then, if the repository variable
    `PROD_URL` is set, waits until `PROD_URL/health` reports that SHA and fails otherwise.
  - `.github/workflows/rollback.yml`: run by hand with an earlier SHA, moves `prod` back.
  - `infra/docker-compose.prod.yml`: production stack; images follow `:prod` and the shared
    watchtower (`nickfedor/watchtower`, the maintained fork) recreates them within minutes.
  - Never `containrrr/watchtower` (archived 2025-12-17), never deploy `:latest`.
- Migrations are expand/contract (backward compatible): `web` and `migrate` are updated
  independently, and a rollback restores old code on the newer schema.

## Security checklist (D-033)
Confirm once at setup and after any compose or Caddy change:
- [ ] Only Caddy listens on 80/443; app, API and database ports are bound to `127.0.0.1` or the
      internal Docker network, never `0.0.0.0` (`docker compose ps`, `ss -tlnp`).
- [ ] Containers run as a non-root user; the database role the app uses is not a superuser.
- [ ] Images are pulled by SHA or the `prod` tag from GHCR, never `:latest`; no secret in
      images, build args or compose files.
- [ ] The server env file is mode 600 and outside the deploy directory; SSH is key-only.
- [ ] A backup was restored into a throwaway container and its row counts checked (see Backups).

## Backups
- Encrypted (`age`), off the VM, on a schedule, by a role that can read every row.
- A backup counts only once restored: a scheduled restore check into a throwaway container,
  with row counts, and an alert when the newest verified backup is older than the agreed age.
  (SPFA's weekly cron wrote truncated dumps for two months before anyone noticed.)
- Until automated backups exist, a manual encrypted dump precedes any import of real data.

## Operations the app must support from the first release
- Structured logs with secrets and personal data redacted; logs readable with
  `docker compose logs`.
- Scheduled jobs either run in-process with a loud boot warning when disabled, or externally;
  every scheduled job pings an external check, so a dead VM is noticed.
- Host maintenance: OS and Docker updates monthly; certificate renewal is automatic (Caddy).

## What Claude can and cannot do here
- Cloud sessions cannot reach the VM (no SSH from the sandbox). Server steps are written as a
  runbook in `docs/operations/` for the owner to run, or done through a Remote Control session
  on the owner's machine when he asks.
- Any change to production (deploy, restart, migration on real data, deletion) waits for the
  owner's explicit go.
