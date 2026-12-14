---
name: dep-proposal
description: Propose a new dependency, library, tool or service before installing it. Use whenever a task seems to need a package or tool not already in the repo's stack allowlist.
effort: medium
---

# Proposing a dependency

Never install or import a new dependency without the owner's explicit go-ahead.

Delegate the fact-gathering to the `af-harness:dep-researcher` agent (Haiku): give it the
candidate, what it is for and the in-stack alternative, and use only the facts it returns with
a URL. Open yourself the source of any fact that decides the outcome (archived status, licence,
a security advisory). The judgement, the comparison with the in-stack alternative and the
recommendation are yours, not the agent's. Write the proposal with:
1. **What it is for** and the exact package (name, current version, licence, maintenance status
   verified on its registry/repo today, not from memory).
2. **What it replaces or unblocks.**
3. **The in-stack alternative** (hand-rolled or an existing dependency) and what it costs in
   quality, fidelity or effort. The question to answer: does refusing it silently degrade what
   the spec asks for?
4. **Blast radius:** bundle/runtime impact, which layers may import it (e.g. never from offline
   or live paths), security exposure.

Then stop and wait for the answer. If approved, add it to the repo's stack allowlist in the
same commit that introduces it.
