---
name: decision
description: Record a resolved ambiguity, an architectural choice or a rejected alternative in the repo's decision log. Use when a choice is made that a future session would otherwise re-ask or re-litigate.
---

# Recording a decision

1. The decision log is `docs/decisions.md` (one file per repo, numbered entries). Create it
   with a `# Decisions` heading if it does not exist.
2. Append one entry, heading `## [D-NNN] <title>`, with the next free number:
   - **ID and date** · **Status** (accepted / superseded by D-xxx)
   - **Context**: the question, in 1–3 lines
   - **Decision**: what was chosen
   - **Alternatives rejected**: each with the one-line reason
   - **Consequences**: what this constrains from now on
3. Never edit an accepted entry's decision. To change it, add a new entry that supersedes it and
   mark the old one `superseded by`.
4. Cite the ID (`[D-xxx]`) wherever code or docs depend on the decision.

Only the owner decides changes to product goals, scope or irreversible steps; record those
decisions with the owner as the decider.
