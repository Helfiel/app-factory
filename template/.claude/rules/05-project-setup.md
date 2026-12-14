# Project setup gate (managed by app-factory)

If `docs/product/brief.md` or `docs/design/brand.json` has `status: draft` (front matter or
JSON field), the project is not set up yet. Before any other work, run
`/af-harness:project-setup` and complete it with the owner: scope first, then brand identity,
then UX/UI parameters. Only an explicit owner prompt can skip this gate.
