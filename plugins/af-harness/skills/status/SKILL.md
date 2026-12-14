---
name: status
description: Harness self-check. Use at the start of work in a project, or when asked whether the harness is loaded, current and adopted by this repo.
effort: low
---
# Harness status (D-029)

1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/status.mjs"` and read the output.
2. Report to the owner in Italian, briefly. Say nothing when everything is fine beyond one line
   ("harness X.Y.Z aggiornato, regole del repo presenti").
3. For each ⚠ line say what it means and the single command that fixes it. Do not run
   `copier update` or `claude plugin update` yourself without the owner's go.
4. The script also runs the decision-log and roadmap checks when the repo has them; a FAILED
   check is a real problem: show its output and fix it if it is local and reversible.
