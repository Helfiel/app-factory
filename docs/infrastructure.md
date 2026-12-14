# Shared production infrastructure

The owner's apps share one production setup. Per-project details live in each app's
`docs/operations/deployment.md` (template: `template/docs/operations/deployment.md`, D-020);
this file holds what is common and the planned infrastructure work. Real host names stay out
of the repo: `<host>` below is the owner's free DDNS host name.

## Current shape
- One Oracle Cloud Always Free ARM64 VM runs the apps with Docker Compose (SPFA today; Exavo
  planned in its E32).
- A dedicated server with persistent storage is why Postgres is the default database for every
  app (owner, 2026-12-14): it runs in its own container next to the app at no extra cost, with
  no managed-service limits.

## Planned: one DDNS host, one subdomain per app
Status: **to do** (owner, 2026-12-14). Reason: the free DDNS plan and free public IPs are
limited, so every app must share one host name and one IP instead of getting its own.
- One free host name on ddnsgeek.com (Dynu), `<host>.ddnsgeek.com`, A record to the VM's
  public IP, with a **wildcard alias** so any `<app>.<host>.ddnsgeek.com` resolves without new
  records (e.g. `spfa.<host>.ddnsgeek.com`, `exavo.<host>.ddnsgeek.com`).
- If the VM's IP is not reserved, a DDNS update client on the VM keeps the record current.
- One shared Caddy instance terminates TLS for all subdomains (automatic certificates per
  subdomain) and routes each one to its app; each app keeps its own origin (cookies, passkeys,
  storage isolated). No path-based routing.
- Migration of SPFA from its current host name to its subdomain needs care: passkeys and
  cookies are bound to the host name, so users re-register or the old name redirects for a
  transition period.
- To check when we build it: Dynu free-plan limits on host names, aliases and wildcard;
  Let's Encrypt rate limits for `ddnsgeek.com` (a shared registrable domain).

## Image updates (D-021)
Per app (in the template): `release.yml` builds arm64 images on a native runner, pushes them to
GHCR tagged with the commit SHA and moves `prod` to it once CI is green; `rollback.yml` moves
`prod` back to a chosen SHA; with the repository variable `PROD_URL` set, both wait until
`/health` reports the SHA and fail loudly otherwise. `infra/docker-compose.prod.yml` runs the
images at `:prod` on the external network `edge`.

Shared stack on the VM (to build together with the DDNS work), one instance for all apps:
- Caddy on 80/443, attached to `edge`, one site block per subdomain.
- watchtower, image `nickfedor/watchtower` (maintained fork; v1.25.0 on 2026-12-08), with
  `WATCHTOWER_LABEL_ENABLE=true` (only containers labelled
  `com.centurylinklabs.watchtower.enable=true`), `WATCHTOWER_INCLUDE_STOPPED=true` and
  `WATCHTOWER_REVIVE_STOPPED=true` (so the one-shot `migrate` job runs on a new image),
  `WATCHTOWER_CLEANUP=true`, `WATCHTOWER_POLL_INTERVAL=300` (default is 24 h), GHCR credentials
  through a mounted Docker `config.json` and `DOCKER_CONFIG` (a read-only `read:packages`
  token). Option names verified on watchtower.nickfedor.com v1.25.0 docs, 2026-12-14.
