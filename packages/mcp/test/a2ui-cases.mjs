/* validate_a2ui reports that both the stdio server (smoke.mjs) and the Worker (worker.mjs) must give: a union prop's
 * real fault, every fault of a message (its own fields, its components' props, the tree it leaves) with the JSON path in
 * the message, a literal union as one line, and the same for JSONL text. `check(call, textOf)` runs them through a
 * client's callTool. */
import assert from "node:assert/strict";

const surface = { version: "1.0", createSurface: { surfaceId: "s", catalogId: "https://horizonui.dev/a2ui/v1/catalog.json" } };
const update = (...components) => [surface, { version: "1.0", updateComponents: { surfaceId: "s", components } }];
const jsonl = (messages) => messages.map((m) => JSON.stringify(m)).join("\n");
// Five faults of three kinds in one message: two props, an unknown type, a child no component has, an orphan.
const fiveFaults = update(
  { id: "root", component: "Column", gap: 5, children: ["prompt", "fw", "missing"] },
  { id: "prompt", component: "PermissionPrompt", title: "Run the tests?", action: { tool: "bash", summary: "Run the tests", risk: "extreme" } },
  { id: "fw", component: "FancyWidget" },
  { id: "orphan", component: "Text", text: "alone" },
);
const expectFive = (report) => {
  assert.match(report, /^5 problems in 1 of 2 messages/);
  assert.match(report, / at \/updateComponents\/components\/0\/gap: expected one of 0, 1, 2, 3, 4, 6, 8, got 5$/m);
  assert.match(report, / at \/updateComponents\/components\/0\/children\/2: no component has id "missing"$/m);
  assert.match(report, / at \/updateComponents\/components\/1\/action\/risk: expected one of "low", "medium", "high", got "extreme"$/m);
  assert.match(report, /component "fw" \(FancyWidget\) at \/updateComponents\/components\/2\/component: Unknown component type 'FancyWidget'/);
  assert.match(report, /component "orphan" \(Text\) at \/updateComponents\/components\/3: not reachable from "root"/);
};

export const CASES = [
  {
    name: "a bad value inside a value-or-binding prop",
    messages: update({ id: "root", component: "PermissionPrompt", title: "Run the tests?", action: { tool: "bash", summary: "Run the tests", risk: "extreme" } }),
    expect(report) {
      assert.match(report, /component "root" \(PermissionPrompt\) at \/updateComponents\/components\/0\/action\/risk: expected one of "low", "medium", "high", got "extreme"/);
      assert.doesNotMatch(report, /Either '@path' or 'path'/);
    },
  },
  {
    name: "four faults in one message",
    messages: update(
      { id: "root", component: "Column", gap: 5, children: ["prompt", "badge", "label"] },
      { id: "prompt", component: "PermissionPrompt", title: "Run the tests?", action: { tool: "bash", summary: "Run the tests", risk: "extreme" } },
      { id: "badge", component: "Badge", label: "New", tone: "purple" },
      { id: "label", component: "Text", text: "Hello", colour: "red" },
    ),
    expect(report) {
      assert.match(report, /^4 problems in 1 of 2 messages/);
      for (const path of ["0/gap", "1/action/risk", "2/tone", "3/colour"]) assert.match(report, new RegExp(` at /updateComponents/components/${path}: `));
    },
  },
  {
    name: "a gap outside its literal values",
    messages: update({ id: "root", component: "Column", gap: 5, children: [] }),
    expect(report) {
      assert.match(report, /^1 problem in 1 of 2 messages/);
      assert.match(report, /at \/updateComponents\/components\/0\/gap: expected one of 0, 1, 2, 3, 4, 6, 8, got 5$/m);
      assert.doesNotMatch(report, /Invalid literal/);
    },
  },
  {
    name: "tree faults beside prop faults and an unknown type",
    messages: fiveFaults,
    expect: expectFive,
  },
  {
    name: "a missing child and an orphan in one message",
    messages: update(
      { id: "root", component: "Column", children: ["a", "missing"] },
      { id: "a", component: "Text", text: "Hi" },
      { id: "orphan", component: "Text", text: "alone" },
    ),
    expect(report) {
      assert.match(report, /^2 problems in 1 of 2 messages/);
      assert.match(report, /component "root" \(Column\) at \/updateComponents\/components\/0\/children\/1: no component has id "missing"$/m);
      assert.match(report, /component "orphan" \(Text\) at \/updateComponents\/components\/2: not reachable from "root"/);
    },
  },
  {
    name: "every fault of a createSurface, at the right pointers",
    messages: [{ version: "v1.0", createSurface: { surfaceId: "s", catalogId: "https://example.com/nope.json" } }],
    expect(report) {
      assert.match(report, /^2 problems in 1 of 1 messages/);
      assert.match(report, /\(createSurface, surface s\): at \/version: expected "1\.0", got "v1\.0"$/m);
      assert.match(report, /\(createSurface, surface s\): at \/createSurface\/catalogId: unknown catalog "https:\/\/example\.com\/nope\.json"/);
      assert.doesNotMatch(report, /\/createSurface\/version/);
    },
  },
  {
    name: "tree and prop faults share the cap of 20 per message",
    messages: update(
      { id: "root", component: "Column", children: Array.from({ length: 18 }, (_, i) => `b${i}`) },
      ...Array.from({ length: 18 }, (_, i) => ({ id: `b${i}`, component: "Badge", label: "New", tone: "purple" })),
      ...Array.from({ length: 4 }, (_, i) => ({ id: `o${i}`, component: "Text", text: "alone" })),
    ),
    expect(report) {
      assert.match(report, /^22 problems in 1 of 2 messages/);
      assert.equal(report.split("\n").filter((l) => l.startsWith("- ")).length, 21);
      assert.match(report, /component "o1" \(Text\) at \/updateComponents\/components\/20: not reachable/);
      assert.match(report, /: and 2 more$/);
    },
  },
  {
    name: "JSONL text, valid",
    messages: jsonl(update({ id: "root", component: "Text", text: "Hello" })),
    expect(report) {
      assert.match(report, /^ok: 2 messages pass strict validation/);
    },
  },
  {
    name: "JSONL text with faults",
    messages: jsonl(fiveFaults),
    expect: expectFive,
  },
  {
    name: "JSONL text with a line that is not JSON",
    messages: `${JSON.stringify(surface)}\n{"version": "1.0", "updateComponents": \n`,
    expect(report) {
      assert.match(report, /^A2UI JSONL line 2 is not valid JSON: /);
    },
  },
  {
    name: "relaxed: an unknown component type is still reported",
    strict: false,
    messages: update({ id: "root", component: "Column", children: ["fw"] }, { id: "fw", component: "FancyWidget" }),
    expect(report) {
      assert.match(report, /^1 problem in 1 of 2 messages \(relaxed validation\)/);
      assert.match(report, /component "fw" \(FancyWidget\) at \/updateComponents\/components\/1\/component: Unknown component type 'FancyWidget'/);
    },
  },
  {
    name: "relaxed: a dangling child and an orphan pass",
    strict: false,
    messages: update(
      { id: "root", component: "Column", children: ["a", "missing"] },
      { id: "a", component: "Text", text: "Hi" },
      { id: "orphan", component: "Text", text: "alone" },
    ),
    expect(report) {
      assert.match(report, /^ok: 2 messages pass relaxed validation/);
    },
  },
  {
    name: "relaxed: no root yet passes",
    strict: false,
    messages: update({ id: "a", component: "Text", text: "Hi" }),
    expect(report) {
      assert.match(report, /^ok: 2 messages pass relaxed validation/);
    },
  },
  {
    name: "Question's moreText, morePlaceholder and submitLabel",
    messages: [
      surface,
      { version: "1.0", updateComponents: { surfaceId: "s", components: [{
        id: "root", component: "Question", title: "Where should notes live?", options: [{ id: "sqlite", label: "SQLite" }, { id: "json", label: "JSON files" }],
        allowOther: true, allowMore: true, value: { "@path": "/a/value" }, otherText: { "@path": "/a/other" }, moreText: { "@path": "/a/more" },
        morePlaceholder: "What should omp explain?", submitLabel: "Answer",
        onSubmit: { event: { name: "feed.answer", context: { value: { "@path": "/a/value" }, other: { "@path": "/a/other" }, more: { "@path": "/a/more" } } } },
      }] } },
      { version: "1.0", updateDataModel: { surfaceId: "s", path: "/", value: { a: { value: ["more"], more: "How much slower is search with JSON files at 5,000 notes?" } } } },
    ],
    expect(report) {
      assert.match(report, /^ok: 3 messages pass strict validation/);
    },
  },
];

export async function checkReports(call, textOf) {
  for (const c of CASES) {
    const report = textOf(await call("validate_a2ui", { messages: c.messages, ...(c.strict === false ? { strict: false } : {}) }));
    try {
      c.expect(report);
    } catch (e) {
      e.message = `${c.name}: ${e.message}\n${report}`;
      throw e;
    }
    console.log(`  ${c.name}: ${report.split("\n").length - 2} line(s) ok`);
  }
}
