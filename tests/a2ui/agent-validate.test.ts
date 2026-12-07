/* @horizonloop/a2ui-agent's validate() reports what the MCP server's validate_a2ui reports: a union prop's real fault,
 * not the binding branch's refinement, every fault of a message (its own fields, its components' props, the tree it
 * leaves) up to 20, then "and N more", each at its JSON Pointer; the same for JSONL text. */
import { validate } from "../../packages/a2ui-agent/src/validate";

const surface = { version: "1.0", createSurface: { surfaceId: "s", catalogId: "https://horizonui.dev/a2ui/v1/catalog.json" } };
const update = (components: unknown[]) => [surface, { version: "1.0", updateComponents: { surfaceId: "s", components } }];

test("a bad value inside a value-or-binding prop names its field and the allowed values", () => {
  const result = validate(update([{ id: "root", component: "PermissionPrompt", title: "Run the tests?", action: { tool: "bash", summary: "Run the tests", risk: "extreme" } }]));
  expect(result.ok).toBe(false);
  expect(result.errors).toEqual([{
    message: 'PermissionPrompt "root": action.risk: expected one of "low", "medium", "high", got "extreme"',
    componentId: "root",
    path: "/1/updateComponents/components/0/action/risk",
  }]);
});

test("a message with more than 20 faults reports 20 and how many more", () => {
  const badges = Array.from({ length: 25 }, (_, i) => ({ id: `b${i}`, component: "Badge", label: "New", tone: "purple" }));
  const result = validate(update([{ id: "root", component: "Column", children: badges.map((b) => b.id) }, ...badges]));
  expect(result.errors).toHaveLength(21);
  expect(result.errors.slice(0, 20).map((e) => e.path)).toEqual(badges.slice(0, 20).map((_, i) => `/1/updateComponents/components/${i + 1}/tone`));
  expect(result.errors[0].message).toBe('Badge "b0": tone: expected one of "accent", "danger", "ai", "warning", "success", "neutral", "info", got "purple"');
  expect(result.errors[20]).toEqual({ message: "message 2: and 5 more", path: "/1" });
});

// Five faults of three kinds in one message: two props, an unknown type, a child no component has, an orphan.
const fiveFaults = update([
  { id: "root", component: "Column", gap: 5, children: ["prompt", "fw", "missing"] },
  { id: "prompt", component: "PermissionPrompt", title: "Run the tests?", action: { tool: "bash", summary: "Run the tests", risk: "extreme" } },
  { id: "fw", component: "FancyWidget" },
  { id: "orphan", component: "Text", text: "alone" },
]);
const fivePaths = ["0/gap", "0/children/2", "1/action/risk", "2/component", "3"].map((p) => `/1/updateComponents/components/${p}`);

test("tree faults are reported with prop faults and an unknown type, in the order of the message", () => {
  const result = validate(fiveFaults);
  expect(result.errors.map((e) => e.path)).toEqual(fivePaths);
  expect(result.errors[1].message).toBe('Column "root": children.2: no component has id "missing"');
  expect(result.errors[4]).toEqual({ message: 'Text "orphan": not reachable from "root": no component in its tree lists "orphan" as a child', componentId: "orphan", path: fivePaths[4] });
});

test("a missing child and an orphan are both reported", () => {
  const result = validate(update([
    { id: "root", component: "Column", children: ["a", "missing"] },
    { id: "a", component: "Text", text: "Hi" },
    { id: "orphan", component: "Text", text: "alone" },
  ]));
  expect(result.errors.map((e) => e.path)).toEqual(["/1/updateComponents/components/0/children/1", "/1/updateComponents/components/2"]);
});

test("every fault of a createSurface, the version at the message's top level", () => {
  const result = validate([{ version: "v1.0", createSurface: { surfaceId: "s", catalogId: "https://example.com/nope.json" } }]);
  expect(result.errors.map((e) => [e.path, e.message])).toEqual([
    ["/0/version", 'message 1 (createSurface): version: expected "1.0", got "v1.0"'],
    ["/0/createSurface/catalogId", expect.stringMatching(/^message 1 \(createSurface\): createSurface\.catalogId: unknown catalog "https:\/\/example\.com\/nope\.json"/)],
  ]);
});

test("tree and prop faults share the cap of 20 per message", () => {
  const badges = Array.from({ length: 18 }, (_, i) => ({ id: `b${i}`, component: "Badge", label: "New", tone: "purple" }));
  const orphans = Array.from({ length: 4 }, (_, i) => ({ id: `o${i}`, component: "Text", text: "alone" }));
  const result = validate(update([{ id: "root", component: "Column", children: badges.map((b) => b.id) }, ...badges, ...orphans]));
  expect(result.errors).toHaveLength(21);
  expect(result.errors.slice(18, 20).map((e) => e.componentId)).toEqual(["o0", "o1"]);
  expect(result.errors[20]).toEqual({ message: "message 2: and 2 more", path: "/1" });
});

test("JSONL text is checked like the array it holds", () => {
  expect(validate(fiveFaults.map((m) => JSON.stringify(m)).join("\n")).errors.map((e) => e.path)).toEqual(fivePaths);
  expect(validate(update([{ id: "root", component: "Text", text: "Hello" }]).map((m) => JSON.stringify(m)).join("\n")).ok).toBe(true);
});

test("relaxed: an unknown component type is still reported", () => {
  const result = validate(update([{ id: "root", component: "Column", children: ["fw"] }, { id: "fw", component: "FancyWidget" }]), { strict: false });
  expect(result.errors.map((e) => e.path)).toEqual(["/1/updateComponents/components/1/component"]);
  expect(result.errors[0].message).toMatch(/^FancyWidget "fw": component: Unknown component type 'FancyWidget'/);
});

test("relaxed: a dangling child, an orphan and no root yet pass", () => {
  const tree = update([
    { id: "root", component: "Column", children: ["a", "missing"] },
    { id: "a", component: "Text", text: "Hi" },
    { id: "orphan", component: "Text", text: "alone" },
  ]);
  expect(validate(tree, { strict: false }).errors).toEqual([]);
  expect(validate(update([{ id: "a", component: "Text", text: "Hi" }]), { strict: false }).errors).toEqual([]);
});

test("Question's moreText, morePlaceholder and submitLabel pass, the field's text bound and sent in onSubmit's context", () => {
  const messages = [
    ...update([{
      id: "root", component: "Question", title: "Where should notes live?", options: [{ id: "sqlite", label: "SQLite" }, { id: "json", label: "JSON files" }],
      allowOther: true, allowMore: true, value: { "@path": "/a/value" }, otherText: { "@path": "/a/other" }, moreText: { "@path": "/a/more" },
      morePlaceholder: "What should omp explain?", submitLabel: "Answer",
      onSubmit: { event: { name: "feed.answer", context: { value: { "@path": "/a/value" }, other: { "@path": "/a/other" }, more: { "@path": "/a/more" } } } },
    }]),
    { version: "1.0", updateDataModel: { surfaceId: "s", path: "/", value: { a: { value: ["more"], more: "How much slower is search with JSON files at 5,000 notes?" } } } },
  ];
  expect(validate(messages).errors).toEqual([]);
});
