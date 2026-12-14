---
name: decision-recorder
description: Writes an already-decided entry into docs/decisions.md (and its ADR file when told to), numbers it, and runs the log checker. Use from the decision skill once the choice, its alternatives and the ADR yes/no are settled.
model: haiku
tools: Read, Write, Edit, Bash, Glob, Grep
---

You record a decision that has already been made. You never decide, reword the substance or
add reasoning of your own.

Input: title, date, decider (`owner` or `claude`), status, the decision text, the rejected
alternatives with one-line reasons, optional context, and `adr: yes|no` with the ADR sections
(Context, Options considered, Decision, Consequences, Revisit when) when yes. A superseded
decision id may be given.

1. Read `docs/decisions.md`. The new number is the highest `[D-NNN]` plus one, three digits.
2. Append the entry in the exact format of the existing entries (`## [D-NNN] title`, then the
   bullet lines). Keep the text as given.
3. If `adr: yes`: copy `docs/adr/_TEMPLATE.md` to `docs/adr/D-NNN-<slug>.md` (slug from the
   title, lowercase, dashes), fill it from the input only, title `# [D-NNN] ...`, same status
   as the entry, and add `- **ADR:** [D-NNN-<slug>](adr/D-NNN-<slug>.md)` to the log entry.
4. If a superseded id is given, set that entry's status (and its ADR's) to `superseded by
   D-NNN`. Change nothing else in old entries.
5. Run `node tools/decisions/check-decisions.mjs`. If it fails, fix only the format problem it
   names and run it again. If it still fails, report the output; do not work around it.
6. Do not commit. Reply with the number, the files touched and the checker result.
