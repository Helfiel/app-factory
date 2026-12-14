# Bootstrap prompt for a new project

Standard prompt to start a new app from app-factory ([D-023]). The owner:

1. creates an empty GitHub repository (default branch `main`) and a claude.ai project with that
   repository **and `Helfiel/app-factory`** attached (the template is private: the session
   needs read access to clone it);
2. pastes this starter block into the project's instructions (Project settings → Instructions),
   because the project coordinator does not read repo rules and the full block is only generated
   by setup itself (D-031):
   ```text
   If docs/product/brief.md, docs/design/brand.json or docs/product/story-map.md is missing or
   has status draft, start a thread that runs /af-harness:project-setup before any other work.
   Talk to the owner in Italian; everything committed is English; work only on main.
   ```
3. pastes the prompt below as the first message, replacing `<owner>/<repo>`;
4. at the end of project setup pastes the generated `docs/product/claude-project-instructions.md`
   block into the project's instructions, replacing the starter block.

The prompt runs the template, it does not ask the agent to read and imitate app-factory: the
result is deterministic, versioned and updatable with `copier update`.

```text
Initialise the repository <owner>/<repo> from the app-factory template, then start project setup.
Work on main only. Talk to me in Italian; everything committed is in English.

1. Check that the repository is empty (at most a README, LICENSE or .gitignore) and that you are
   on main. If it is not empty, stop and tell me what is there.
2. Generate the project with Copier (Python tool; use uvx, or pipx run if uv is missing):
     uvx --from "copier>=9.4,<10" copier copy \
       --data project_slug=<repo> --data github_repo=<owner>/<repo> \
       gh:Helfiel/app-factory .
   Accept the default database (postgres) unless I said otherwise. If the clone fails for
   access, stop and tell me: app-factory must be attached to this project.
   Do not modify generated files by hand to "fix" the template: report the problem instead.
3. Run: corepack enable && pnpm install && pnpm verify. All of it must pass. pnpm install creates
   pnpm-lock.yaml: it is committed (CI installs with --frozen-lockfile).
4. Commit everything on main as
     chore: scaffold from app-factory template (<_commit from .copier-answers.yml>)
   and push. Then check that the CI run of that commit on GitHub Actions is green; if it is not,
   report the failing job and step.
5. Run /af-harness:project-setup and stop at its first questions: the answers on purpose, scope,
   brand and UX are mine, never fill them in yourself.
```

## Updating a project later

Inside the project: `uvx --from "copier>=9.4,<10" copier update` (resolve conflicts, then
`pnpm verify`, commit on `main`). Harness skills and hooks update separately, through the
plugin version.
