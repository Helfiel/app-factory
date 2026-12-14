import { test } from "node:test";
import assert from "node:assert/strict";
import { parseLog, parseAdrs, check } from "../template/tools/decisions/check-decisions.mjs";

const LOG = `# Decisions

## [D-001] Small choice
- **Date:** 2026-12-14 · **Status:** accepted · **Decider:** owner
- **Decision:** x.

## [D-002] Big choice
- **Date:** 2026-12-14 · **Status:** superseded by D-003 · **Decider:** owner
- **ADR:** [D-002-big-choice](adr/D-002-big-choice.md)

## [D-003] Newer big choice
- **Date:** 2026-12-15 · **Status:** accepted · **Decider:** claude
- **ADR:** [D-003-newer](adr/D-003-newer.md)
`;
const adr = (name, text) => ({ name, text });

test("parses entries with status and linked ADR", () => {
  const e = parseLog(LOG);
  assert.deepEqual(e.map((x) => [x.id, x.status, x.adr]), [
    ["D-001", "accepted", null],
    ["D-002", "superseded by D-003", "D-002-big-choice.md"],
    ["D-003", "accepted", "D-003-newer.md"],
  ]);
});

test("a consistent log and ADR set passes", () => {
  const adrs = parseAdrs([
    adr("D-002-big-choice.md", "# [D-002] Big choice\n- **Date:** x · **Status:** superseded by D-003 · **Decider:** owner\n"),
    adr("D-003-newer.md", "# [D-003] Newer\n- **Status:** accepted\n"),
  ]);
  assert.deepEqual(check(parseLog(LOG), adrs), []);
});

test("every ADR needs its entry, a back link, a matching title and status", () => {
  const adrs = parseAdrs([
    adr("D-002-big-choice.md", "# [D-002] Big\n- **Status:** accepted\n"),
    adr("D-003-newer.md", "# [D-009] Wrong title\n- **Status:** accepted\n"),
    adr("D-004-orphan.md", "# [D-004] Orphan\n- **Status:** accepted\n"),
    adr("D-001-unlinked.md", "# [D-001] Unlinked\n- **Status:** accepted\n"),
    adr("0001-stack.md", "# Stack\n"),
  ]);
  const errs = check(parseLog(LOG), adrs);
  assert.ok(errs.some((e) => e.includes('D-002-big-choice.md: status "accepted" differs')));
  assert.ok(errs.some((e) => e.includes('D-003-newer.md: title must start with "# [D-003]"')));
  assert.ok(errs.some((e) => e.includes("D-004-orphan.md: no D-004 entry")));
  assert.ok(errs.some((e) => e.includes("D-001-unlinked.md: the D-001 entry in decisions.md does not link it")));
  assert.ok(errs.some((e) => e.includes("0001-stack.md: name must be D-NNN-<slug>.md")));
});

test("log ids are unique and ascending, statuses valid, links and supersessions resolve", () => {
  const log = `## [D-002] A
- **Status:** accepted
## [D-001] B
- **Status:** maybe
## [D-002] C
- **Status:** superseded by D-099
## [D-005] D
- **ADR:** [x](adr/D-005-missing.md)
## [D-006] E
- **Status:** superseded
- **ADR:** [x](adr/D-007-other.md)
`;
  const errs = check(parseLog(log), []);
  assert.ok(errs.some((e) => e.includes("D-001 is out of order")));
  assert.ok(errs.some((e) => e.includes('status "maybe"')));
  assert.ok(errs.some((e) => e.includes("duplicate D-002")));
  assert.ok(errs.some((e) => e.includes("superseded by unknown D-099")));
  assert.ok(errs.some((e) => e.includes("D-005 has no **Status:**")));
  assert.ok(errs.some((e) => e.includes("D-005-missing.md, which does not exist")));
  assert.ok(errs.some((e) => e.includes("D-006 is superseded but names no D-NNN")));
  assert.ok(errs.some((e) => e.includes("D-006 links an ADR of another decision")));
});

test("entries inside HTML comments (the template's format example) are ignored", () => {
  const text = `# Decisions\n\n<!-- Entry format:\n## [D-001] Short title\n- **ADR:** [D-001-x](adr/D-001-x.md)\n-->\n`;
  assert.deepEqual(parseLog(text), []);
  assert.deepEqual(check(parseLog(text), []), []);
});
