# [D-025] Database: PostgreSQL 16 + Drizzle by default, SQLite + Drizzle as a variant

- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Log entry:** `docs/decisions.md` [D-025]

## Context
Three of the four apps use PostgreSQL (SPFA, Exavo, Clivans); fantaquant uses SQLite with
Drizzle. The apps mostly handle money or growing data. The production target (D-020) is a
shared VM where Postgres runs in its own container. The harness gap analysis flagged the missing
database baseline as a structural gap before the first new project.

## Options considered
1. **PostgreSQL + raw `pg` and SQL migrations (SPFA, Exavo).** Proven, no ORM. The schema exists
   only as SQL, queries are untyped, each project rebuilds its migration tooling.
2. **PostgreSQL + Drizzle by default, SQLite + Drizzle as a variant (chosen).** Exact numeric
   types, concurrent writers and JSONB on Postgres; zero-server SQLite where it fits. Drizzle
   gives a typed schema, generated SQL migrations that are reviewed and committed, and the same
   code shape for both engines, which makes a later move less traumatic.
3. **SQLite by default.** Zero setup, but weak concurrent writes, no native decimal, and moving
   to Postgres later is a real migration.

## Decision
Option 2, confirmed by the owner on 2026-12-14. In the template: `packages/db` with the Drizzle
schema, a client factory that fails loudly when `DATABASE_URL`/`DATABASE_PATH` is missing,
`pnpm db:generate` and `pnpm db:migrate`; a one-shot `migrate` image target; Postgres 16 in
local compose and as a CI service. Money is `numeric(19,4)` + currency on Postgres and integer
minor units + currency on SQLite.

## Consequences
- CI fails when the schema changed without a committed migration.
- The SQLite variant needs a C toolchain in the Docker build stage (better-sqlite3 compiles
  from source).
- Existing apps are not migrated (D-001).

## Revisit when
Drizzle 1.0 stabilises (currently release candidates) and changes the migration format, or a
project needs a database feature Drizzle cannot express.
