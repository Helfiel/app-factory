---
status: draft
---
# Story map

> Built and re-planned with `/af-harness:roadmap` (D-016). This file is the plan; epics are the
> specs; `docs/ROADMAP.md` is generated from both. Tables below are read by
> `tools/roadmap/build-roadmap.mjs`: keep their headers and the `id` column.

## Outcomes
<!-- 3-5 measurable outcomes: what changes for the user. Releases name the outcome they move.
| id | Outcome | Measure |
|---|---|---|
| O1 | The owner knows where the money goes each month | weekly review under 10 min |
-->

## Journeys
<!-- Columns of the map, left to right in the order the user lives them. A journey is a user
activity (verb + object), not a technical component. One journey = one mockup page (D-015).
Enablers with no screen of their own (auth, deploy, sync engine) belong to the journey that
first needs them; use `cross-cutting` in an epic only when no journey fits.
| id | Journey | Mockup | Outcomes |
|---|---|---|---|
| J1 | Sign in and see the month | overview.html | O1 |
-->

## Releases
<!-- Rows of the map, top to bottom. R1 is the walking skeleton: the thinnest end-to-end path
through every journey that has one, deployed, with real data. Horizons: `done`, `now` (exactly
one: full EARS specs, live mockups), `next` (epic stubs, status proposed), `later` (lines in
the backlog below, no epic numbers yet).
| id | Name | Horizon | Outcome increment | Exit evidence |
|---|---|---|---|---|
| R1 | Walking skeleton | now | O1: one real month visible end to end | owner reads his own month on the deployed app |
-->

## Later backlog
<!-- Ideas not yet numbered. They get an epic id only when their release moves to `next`.
| Journey | Release | Item |
|---|---|---|
| J1 | R3 | Compare two months |
-->

## Re-planning log
<!-- One line per re-plan (at every release exit): date, what moved, why, [D-NNN] if any. -->
