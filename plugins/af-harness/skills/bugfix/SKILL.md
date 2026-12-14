---
name: bugfix
description: Five-step root-cause lifecycle for any non-trivial bug. Use when asked to fix, debug or investigate a bug, an error, a wrong figure or a regression.
effort: high
---

# Bug fix lifecycle

No skipping ahead to the fix. Every non-trivial bug goes through all five steps.

1. **Scan.** Before debugging, search the repo's troubleshooting log (`docs/TROUBLESHOOTING.md`
   or the file the repo's CLAUDE.md names) for a matching symptom. Treat its
   `Prevention (warn)` lines as hard constraints.
2. **Find the root cause, then audit for siblings.** Fix the cause, never the symptom. A silent
   fallback that masks a failure (a default value, a swallowed `catch`) is itself a bug. Once the
   cause is known, search for the same or a structurally similar pattern elsewhere (other call
   sites of the helper, other routes missing the same check, other bulk paths with the same
   shape) and list every hit. Delegate the search to the `af-harness:sibling-auditor` agent (Sonnet,
   read-only) with the root cause, the file and line and the shape of the pattern; check the
   `same bug` hits yourself before fixing them.
3. **Plan the fix and its tests together**, before writing the fix: what breaks, what changes,
   and the test that would have caught it. Include a **negative** test where relevant ("an
   untouched field/row is left alone"), because the positive test passes against the bug too.
4. **Implement, then verify.** Apply the fix and the sibling fixes, run the planned tests and
   the affected suite. Report failures with their output.
5. **Document.** Add or update the troubleshooting entry:
   - Symptom (max 2 lines) · Root cause (1–2 lines) · Fix (1 line) · `Prevention (warn):` (one imperative line)
   - If the bug reveals a durable rule, also add it to the doc that owns the concern
     (architecture or design doc), so it is discoverable without reading the log.

When a latent bug turns up while working on something else: fix it if it is cheap and low
risk and say so in the recap; otherwise log it and flag it. Never leave it silently.
