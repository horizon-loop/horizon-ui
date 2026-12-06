/* validate_a2ui reports that both the stdio server (smoke.mjs) and the Worker (worker.mjs) must give: a union prop's
 * real fault, every fault of a message, and a literal union as one line. `check(call, textOf)` runs them through a
 * client's callTool. */
import assert from "node:assert/strict";

const surface = { version: "1.0", createSurface: { surfaceId: "s", catalogId: "https://horizonui.dev/a2ui/v1/catalog.json" } };
const update = (...components) => [surface, { version: "1.0", updateComponents: { surfaceId: "s", components } }];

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
];

export async function checkReports(call, textOf) {
  for (const c of CASES) {
    const report = textOf(await call("validate_a2ui", { messages: c.messages }));
    try {
      c.expect(report);
    } catch (e) {
      e.message = `${c.name}: ${e.message}\n${report}`;
      throw e;
    }
    console.log(`  ${c.name}: ${report.split("\n").length - 2} line(s) ok`);
  }
}
