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

## Image updates (D-021, proposed)
CI builds each image on a native arm64 runner and pushes it to GHCR tagged with the commit
SHA; after the build and tests pass, it moves the `prod` tag to that SHA. On the VM the
maintained watchtower fork (`nicholas-fedor/watchtower`) watches `:prod` and recreates the
container within minutes, as today. A manual "Rollback" workflow moves `prod` back to a chosen
SHA; a post-deploy CI job polls the app's `/version` until it reports the new SHA and turns red
otherwise, so a deploy can no longer fail silently.
