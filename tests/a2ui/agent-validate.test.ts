/* @horizonloop/a2ui-agent's validate() reports what the MCP server's validate_a2ui reports: a union prop's real fault,
 * not the binding branch's refinement, and every fault of a message up to 20, then "and N more". */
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
