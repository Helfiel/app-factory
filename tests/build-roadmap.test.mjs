import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFrontMatter, extractCriteria, validate, untraced, render, merge, mockupAlignment, parseStoryMap, validateStoryMap } from "../template/tools/roadmap/build-roadmap.mjs";

const epic = (file, fm, acs = []) => ({ file, fm, criteria: acs });

test("parses front matter scalars, numbers and inline lists", () => {
  const fm = parseFrontMatter('---\nid: E12\ntitle: "Overview"\norder: 3\ndepends_on: [E01, E02]\n---\n# x');
  assert.deepEqual(fm, { id: "E12", title: "Overview", order: 3, depends_on: ["E01", "E02"] });
});

test("extracts AC ids with manual and withdrawn markers", () => {
  const acs = extractCriteria("- **AC-12.1** When x [e2e]\n- **AC-12.2** If y [manual]\n- **AC-12.3** withdrawn");
  assert.deepEqual(acs, [
    { id: "AC-12.1", manual: false, withdrawn: false, mockups: [] },
    { id: "AC-12.2", manual: true, withdrawn: false, mockups: [] },
    { id: "AC-12.3", manual: false, withdrawn: true, mockups: [] },
  ]);
});

test("validate catches bad status, duplicate ids, foreign ACs and unknown dependencies", () => {
  const errs = validate([
    epic("E01-a.md", { id: "E01", title: "A", status: "doing" }),
    epic("E02-b.md", { id: "E02", title: "B", status: "ready", depends_on: ["E09"] }, [{ id: "AC-3.1" }]),
    epic("E02-c.md", { id: "E02", title: "C", status: "ready" }),
  ]);
  assert.ok(errs.some((e) => e.includes('status "doing"')));
  assert.ok(errs.some((e) => e.includes("unknown E09")));
  assert.ok(errs.some((e) => e.includes("AC-3.1 does not belong")));
  assert.ok(errs.some((e) => e.includes("duplicate id E02")));
});

test("untraced only checks in-progress and done epics, skipping manual and withdrawn", () => {
  const epics = [
    epic("E01-a.md", { id: "E01", status: "done" }, [
      { id: "AC-1.1", manual: false, withdrawn: false },
      { id: "AC-1.2", manual: true, withdrawn: false },
      { id: "AC-1.3", manual: false, withdrawn: true },
      { id: "AC-1.4", manual: false, withdrawn: false },
    ]),
    epic("E02-b.md", { id: "E02", status: "proposed" }, [{ id: "AC-2.1", manual: false, withdrawn: false }]),
  ];
  assert.deepEqual(untraced(epics, 'it("AC-1.1 works")'), ["E01 AC-1.4"]);
  assert.deepEqual(untraced(epics, 'it("AC-1.10 works")'), ["E01 AC-1.1", "E01 AC-1.4"]);
});

test("render lists live epics, retires cancelled ones, and merge keeps human text", () => {
  const out = render([
    epic("E01-a.md", { id: "E01", title: "A", status: "done", order: 1 }),
    epic("E02-b.md", { id: "E02", title: "B", status: "cancelled" }),
    epic("E03-c.md", { id: "E03", title: "C", status: "ready", order: 2, depends_on: ["E01"] }),
  ]);
  assert.match(out, /E01 --> E03/);
  assert.match(out, /Cancelled \(numbers retired\): E02/);
  const merged = merge("# Roadmap\n\nIntro kept.\n\n" + out + "\n\nOutro kept.\n", out);
  assert.match(merged, /Intro kept\.[\s\S]*Outro kept\./);
});

test("E01 owns AC-1.x and AC-01.x (leading zeros ignored)", () => {
  const errs = validate([epic("E01-a.md", { id: "E01", title: "A", status: "ready" }, [{ id: "AC-1.1" }, { id: "AC-01.2" }])]);
  assert.deepEqual(errs, []);
});

test("mockup alignment works in both directions", () => {
  const epics = [
    epic("E03-a.md", { id: "E03", status: "ready" }, extractCriteria(
      "- **AC-3.1** When x, the app shall show y as in mockups/overview.html. [e2e]\n" +
      "- **AC-3.2** When z, the app shall show w as in mockups/overview.html. [e2e]\n" +
      "- **AC-3.3** withdrawn",
    )),
  ];
  const mockups = new Map([["overview.html", new Set(["AC-3.1", "AC-03.3", "AC-9.9"])]]);
  const errs = mockupAlignment(epics, mockups);
  assert.ok(errs.some((e) => e.includes("AC-3.2: mockups/overview.html has no element")));
  assert.ok(errs.some((e) => e.includes('data-ac="AC-03.3" matches no live')));
  assert.ok(errs.some((e) => e.includes('data-ac="AC-9.9" matches no live')));
  assert.ok(!errs.some((e) => e.includes("AC-3.1:")));
});

test("citing a missing mockup is an error", () => {
  const epics = [epic("E04-a.md", { id: "E04", status: "ready" }, extractCriteria("- **AC-4.1** as in mockups/nope.html [e2e]"))];
  assert.ok(mockupAlignment(epics, new Map())[0].includes("does not exist"));
});

const MAP = `# Story map
## Journeys
<!-- | J9 | ignored example | x.html | -->
| id | Journey (user activity) | Mockup | Outcomes |
|---|---|---|---|
| J1 | See the month | \`overview.html\` | O1 |
| J2 | Fix categories | review.html | O1 |

## Releases
| id | Name | Horizon | Outcome increment |
|---|---|---|---|
| R1 | Walking skeleton | done | O1 |
| R2 | Review loop | now | O1 |
| R3 | Insights | next | O1 |
| R4 | Sharing | later | O1 |
`;

test("story map tables are parsed, comments and backticks ignored", () => {
  const map = parseStoryMap(MAP);
  assert.deepEqual(map.journeys, [
    { id: "J1", name: "See the month", mockup: "overview.html" },
    { id: "J2", name: "Fix categories", mockup: "review.html" },
  ]);
  assert.deepEqual(map.releases.map((r) => `${r.id}:${r.horizon}`), ["R1:done", "R2:now", "R3:next", "R4:later"]);
  assert.equal(parseStoryMap("# Story map\n<!-- | id | Journey |\n|---|---|\n| J1 | x | -->\n"), null);
});

test("story map validation enforces journeys, releases and horizons", () => {
  const map = parseStoryMap(MAP);
  const errs = validateStoryMap(map, [
    epic("E01-a.md", { id: "E01", status: "done", journey: "J1", release: "R1" }),
    epic("E02-b.md", { id: "E02", status: "ready", journey: "J2", release: "R2" }),
    epic("E03-c.md", { id: "E03", status: "ready", journey: "J1", release: "R3" }),
    epic("E04-d.md", { id: "E04", status: "proposed", journey: "J1", release: "R4" }),
    epic("E05-e.md", { id: "E05", status: "proposed", journey: "J7", release: "R9" }),
    epic("E06-f.md", { id: "E06", status: "in-progress", journey: "J1", release: "R1" }),
    epic("E07-g.md", { id: "E07", status: "proposed", journey: "cross-cutting", release: "R3" }),
    epic("E08-h.md", { id: "E08", status: "cancelled" }),
    epic("E09-i.md", { id: "E09", status: "parked", journey: "J2", release: "R4" }),
  ]);
  assert.ok(errs.some((e) => e.includes("E03 is ready but R3 is not the \"now\" release")));
  assert.ok(errs.some((e) => e.includes("R4 is \"later\"")));
  assert.ok(errs.some((e) => e.includes('journey "J7"')));
  assert.ok(errs.some((e) => e.includes('release "R9"')));
  assert.ok(errs.some((e) => e.includes("R1 is done but E06 is in-progress")));
  assert.ok(!errs.some((e) => /E0[1279]/.test(e.split(":")[0])), errs.join("\n"));
});

test("story map rejects bad ids, horizons and a second now release", () => {
  const errs = validateStoryMap(
    { journeys: [{ id: "J1" }, { id: "J1" }, { id: "Q2" }], releases: [{ id: "R1", horizon: "now" }, { id: "R2", horizon: "now" }, { id: "R3", horizon: "soon" }] },
    [],
  );
  assert.ok(errs.some((e) => e.includes("duplicate journey J1")));
  assert.ok(errs.some((e) => e.includes('journey id "Q2"')));
  assert.ok(errs.some((e) => e.includes("only one release can be \"now\"")));
  assert.ok(errs.some((e) => e.includes('horizon "soon"')));
});

test("render opens with the journeys x releases matrix and orders work by release", () => {
  const map = parseStoryMap(MAP);
  const out = render([
    epic("E05-x.md", { id: "E05", title: "X", status: "proposed", journey: "J2", release: "R3", order: 1 }),
    epic("E02-b.md", { id: "E02", title: "B", status: "ready", journey: "J2", release: "R2", order: 2 }),
    epic("E04-c.md", { id: "E04", title: "C", status: "ready", journey: "J2", release: "R2", order: 1 }),
    epic("E01-a.md", { id: "E01", title: "A", status: "done", journey: "J1", release: "R1" }),
    epic("E06-d.md", { id: "E06", title: "D", status: "proposed", journey: "cross-cutting", release: "R3" }),
  ], map);
  assert.ok(out.indexOf("## Story map") < out.indexOf("## Dependency graph"));
  assert.match(out, /\| R2 Review loop \| now \|  \| \[E04\]\(epics\/E04-c\.md\) ready<br>\[E02\]\(epics\/E02-b\.md\) ready \|  \|/);
  assert.match(out, /\| Cross-cutting \|/);
  const order = [...out.matchAll(/\| R\d \| \d* \| \[(E\d+)/g)].map((m) => m[1]);
  assert.deepEqual(order, ["E01", "E04", "E02", "E05", "E06"]);
});
