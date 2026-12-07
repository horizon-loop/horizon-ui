import { cleanup, render, screen } from "@testing-library/react";
import { DataGrid, DecisionCard, HorizonProvider, ModelPicker, PermissionPrompt, PromptComposer, Question, Tree } from "../../src";
import { createAgent } from "../../src/agent";
import type { AgentComponent } from "../../src/agent";

beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false; });
afterEach(cleanup);

const tick = () => new Promise((r) => setTimeout(r, 0));
const OPTIONS = [{ id: "rerun", label: "Rerun the job" }, { id: "skip", label: "Skip the test" }];
const AI_KIT = ["Question", "PromptComposer", "ModelPicker", "DecisionCard", "DiffReview", "DataGrid", "Tree", "PermissionPrompt"];
const ROWS = Array.from({ length: 14 }, (_, i) => ({ id: `r${i}`, name: `Run ${i}` }));
const byKind = (all: AgentComponent[], kind: string) => all.find((c) => c.component === kind)!;

test("without include the AI kit is invisible, parts too: no Allow button to press", async () => {
  const agent = createAgent();
  render(
    <HorizonProvider agent={agent}>
      <Question title="Fix how?" options={OPTIONS} />
      <PermissionPrompt action={{ tool: "Bash", summary: "Delete the build folder", command: "rm -rf build" }} />
    </HorizonProvider>,
  );
  await tick();
  expect(screen.getAllByRole("button", { name: /allow/i }).length).toBeGreaterThan(0);
  const seen = agent.snapshot().filter((c) => c.ref !== "more" && c.ref !== "closed");
  expect(seen).toEqual([]);
  const r = await agent.act({ steps: [{ ref: "Allow once", action: "press" }] });
  expect(r.ok).toBe(false);
});

test("included, each kind reads and acts through its own actions", async () => {
  const agent = createAgent({ include: AI_KIT });
  const submitted = vi.fn(); const sent = vi.fn(); const picked = vi.fn(); const selected = vi.fn();
  render(
    <HorizonProvider agent={agent}>
      <Question title="Fix how?" options={OPTIONS} onSubmit={submitted} />
      <PromptComposer onSubmit={sent} />
      <DecisionCard title="Which fix?" options={[{ id: "a", title: "Patch it", description: "" }, { id: "b", title: "Rewrite it", description: "" }]} onValueChange={picked} />
      <DataGrid aria-label="Runs" columns={[{ key: "name", header: "Name" }]} rows={ROWS} onSelectedChange={selected} />
      <Tree aria-label="Files" nodes={[{ id: "src", label: "src", children: [{ id: "src/a.ts", label: "a.ts" }] }]} />
    </HorizonProvider>,
  );
  await tick();
  const snap = agent.snapshot();
  // Only the owners: no TextArea, Send button, model picker or row checkbox of their own.
  expect(snap.filter((c) => c.ref !== "more" && c.ref !== "closed").map((c) => c.component)).toEqual(["Question", "PromptComposer", "DecisionCard", "DataGrid", "Tree"]);
  const grid = byKind(snap, "DataGrid");
  expect(grid.items).toBeUndefined();
  expect(grid.more).toBe(14);
  expect(await agent.query({ within: grid.ref, text: "Run 13" })).toMatchObject([{ items: [{ value: "r13", label: "Run 13" }] }]);

  const r = await agent.act({ steps: [
    { ref: "Fix how?", action: "setValue", args: [["Skip the test"]] },
    { ref: "Fix how?", action: "submit" },
    { ref: "Prompt", action: "setValue", args: ["Run the tests"] },
    { ref: "Prompt", action: "submit" },
    { ref: "Which fix?", action: "select", args: ["Rewrite it"] },
    { ref: "Runs", action: "setSelected", args: [["r1", "r2"]] },
    { ref: "Files", action: "open", args: ["src"] },
    { ref: "Files", action: "setSelected", args: ["a.ts"] },
  ] });
  expect(r.error).toBeUndefined();
  expect(submitted).toHaveBeenCalledWith(["skip"], undefined);
  expect(sent).toHaveBeenCalledWith(expect.objectContaining({ text: "Run the tests" }));
  expect(picked.mock.calls.at(-1)?.[0]).toBe("b");
  expect(selected.mock.calls.at(-1)?.[0]).toEqual(["r1", "r2"]);
  const tree = byKind(agent.snapshot(), "Tree") as AgentComponent & { selected?: string; expanded?: string[] };
  expect(tree.selected).toBe("src/a.ts");
  expect(tree.expanded).toContain("src");
});

test("ModelPicker takes a model by name", async () => {
  const agent = createAgent({ include: ["ModelPicker"] });
  const chose = vi.fn();
  render(<HorizonProvider agent={agent}><ModelPicker models={[{ id: "m1", name: "Fast" }, { id: "m2", name: "Deep" }]} defaultValue="m1" onValueChange={chose} /></HorizonProvider>);
  await tick();
  expect(await agent.act({ steps: [{ ref: "Model", action: "setValue", args: ["Deep"] }] })).toMatchObject({ ok: true });
  expect(chose.mock.calls.at(-1)?.[0]).toBe("m2");
});

test("PermissionPrompt reads, and every action needs a person", async () => {
  const agent = createAgent({ include: ["PermissionPrompt"] });
  const decided = vi.fn();
  render(<HorizonProvider agent={agent}><PermissionPrompt title="Run a command" action={{ tool: "Bash", summary: "Delete the build folder", command: "rm -rf build" }} onDecision={decided} /></HorizonProvider>);
  await tick();
  const [prompt] = agent.snapshot();
  expect(prompt).toMatchObject({ component: "PermissionPrompt", label: "Run a command", actions: [], decided: null });
  for (const action of ["press", "setDecided", "allow", "approve", "deny", "setValue"]) {
    const r = await agent.act({ steps: [{ ref: prompt.ref, action, args: ["Allow once"] }] });
    expect(r.ok).toBe(false);
    expect(r.error?.message).toMatch(/^Needs a person/);
  }
  expect(decided).not.toHaveBeenCalled();
});
