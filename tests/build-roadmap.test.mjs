import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFrontMatter, extractCriteria, validate, untraced, render, merge, mockupAlignment } from "../template/tools/roadmap/build-roadmap.mjs";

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
