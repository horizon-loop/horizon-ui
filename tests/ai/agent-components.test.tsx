import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Blueprint, HorizonProvider, Question, ReviewFinding } from "../../src";
import type { BlueprintEdge, BlueprintGroup, BlueprintNode, Finding, QuestionOption } from "../../src";
import { layoutBlueprint } from "../../src/components/ai/blueprintLayout";
import { DEMO_BLUEPRINT, DEMO_FINDINGS } from "../../src/components/ai/fixtures";

const wrap = (ui: React.ReactElement) => render(<HorizonProvider>{ui}</HorizonProvider>);

/* ---------------------------------------------------------------- Blueprint */

const MARGIN = { x: 16, top: 16, bottom: 44 };
const box = (el: HTMLElement) => ({ x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: parseFloat(el.style.width), h: parseFloat(el.style.height) });
const node = (label: string) => screen.getByText(label).closest<HTMLElement>("[data-node-id]")!;

test("Blueprint lays the overview out left to right, groups as blocks, edges straight where the nodes line up", () => {
  const { nodes, groups, edges } = DEMO_BLUEPRINT;
  const l = layoutBlueprint({ nodes, groups, edges, level: "", narrow: false, margin: MARGIN });
  const at = (id: string) => l.nodes.find((n) => n.node.id === id)!.box;
  // Agent host, then the stream, then the client app: ranks by the longest path between the blocks.
  expect(at("model").x).toBeLessThan(at("stream").x);
  expect(at("stream").x).toBeLessThan(at("processor").x);
  // Inside a group the direction turns: the agent host stacks its nodes, the renderer lines them up again.
  expect(at("model").x).toBe(at("sdk").x);
  expect(at("model").y).toBeLessThan(at("sdk").y);
  expect(at("processor").y).toBe(at("registry").y);
  // Nodes pulled in line with their sources: SDK → stream and stream → processor run straight.
  const cy = (b: { y: number; h: number }) => b.y + b.h / 2;
  expect(cy(at("sdk"))).toBe(cy(at("stream")));
  expect(cy(at("stream"))).toBe(cy(at("processor")));
  expect(l.edges.find((e) => e.key === "n:stream>n:processor")!.d).toMatch(/^M[\d.]+ [\d.]+ L[\d.]+ [\d.]+$/);
  // Every node sits inside its group's box.
  for (const g of l.groups) {
    for (const n of nodes.filter((x) => x.group === g.group.id)) {
      const b = at(n.id);
      expect(b.x).toBeGreaterThanOrEqual(g.box.x);
      expect(b.x + b.w).toBeLessThanOrEqual(g.box.x + g.box.w);
    }
  }
  expect(l.groups.find((g) => g.group.id === "client")!.count).toBe(5); // 4 nodes and the renderer group
});

test("Blueprint opens one level with ports for the edges that leave it; a narrow overview closes its groups", () => {
  const { nodes, groups, edges } = DEMO_BLUEPRINT;
  const inside = layoutBlueprint({ nodes, groups, edges, level: "client", narrow: true, margin: MARGIN });
  expect(inside.nodes.map((n) => n.node.id).sort()).toEqual(["data", "processor", "registry", "views"]);
  expect(inside.ports.map((p) => p.label).sort()).toEqual(["from SSE stream", "to SSE stream"]);
  const port = (dir: string) => inside.ports.find((p) => p.dir === dir)!.box;
  // Top to bottom: in-port first, out-port last.
  expect(port("in").y).toBeLessThan(inside.nodes.find((n) => n.node.id === "processor")!.box.y);
  expect(port("out").y).toBeGreaterThan(inside.nodes.find((n) => n.node.id === "data")!.box.y);
  expect(inside.visualOf("stream", "from")).toBe("p:in:stream");

  const overview = layoutBlueprint({ nodes, groups, edges, level: "", narrow: true, margin: MARGIN });
  expect(overview.groups.filter((g) => g.collapsed).map((g) => g.group.id).sort()).toEqual(["client", "host"]);
  expect(overview.nodes.map((n) => n.node.id).sort()).toEqual(["stream", "tools"]);
  // The stream and the client app talk both ways: two edges, side by side.
  const there = overview.edges.find((e) => e.key === "n:stream>g:client")!;
  const back = overview.edges.find((e) => e.key === "g:client>n:stream")!;
  expect(there.d).not.toBe(back.d);
});

test("Blueprint steps through a flow: current edge animated, past lit, next faint", async () => {
  const onStepChange = vi.fn();
  const { container } = wrap(<Blueprint onStepChange={onStepChange} />);
  expect(screen.getByText("Step 3 of 5")).toBeTruthy();
  const state = (key: string) => container.querySelector(`[data-edge="${key}"]`)!.getAttribute("data-state");
  expect(state("n:stream>n:processor")).toBe("cur");
  expect(state("n:model>n:sdk")).toBe("past");
  expect(state("n:registry>n:views")).toBe("next");
  expect(state("n:processor>n:data")).toBe("off");
  expect(node("SSE stream").hasAttribute("data-current")).toBe(true);
  await userEvent.click(screen.getByRole("button", { name: "Next step" }));
  expect(onStepChange).toHaveBeenLastCalledWith(3, expect.objectContaining({ source: "user" }));
  expect(screen.getByText("Step 4 of 5")).toBeTruthy();
  expect(state("n:processor>n:registry")).toBe("cur");
  await userEvent.click(screen.getByRole("button", { name: "Next step" }));
  expect((screen.getByRole("button", { name: "Next step" }) as HTMLButtonElement).disabled).toBe(true);
});

test("Blueprint step is controllable", async () => {
  const onStepChange = vi.fn();
  // A controlled step is content: pass the diagram too.
  wrap(<Blueprint {...DEMO_BLUEPRINT} step={0} onStepChange={onStepChange} />);
  expect((screen.getByRole("button", { name: "Previous step" }) as HTMLButtonElement).disabled).toBe(true);
  await userEvent.click(screen.getByRole("button", { name: "Next step" }));
  expect(onStepChange).toHaveBeenCalledWith(1, expect.objectContaining({ source: "user" }));
  expect(screen.getByText("Step 1 of 5")).toBeTruthy();
});

test("Blueprint opens a group from its label, shows a breadcrumb and goes back with Escape", async () => {
  const onLevelChange = vi.fn();
  wrap(<Blueprint onLevelChange={onLevelChange} />);
  await userEvent.click(screen.getByRole("button", { name: /^Open Client app/ }));
  expect(onLevelChange).toHaveBeenCalledWith("client", expect.objectContaining({ source: "user" }));
  const crumb = screen.getByRole("navigation", { name: "Diagram level" });
  expect(within(crumb).getByText("Client app").getAttribute("aria-current")).toBe("location");
  expect(screen.queryByText("Model")).toBeNull();
  expect(screen.getByText("from SSE stream")).toBeTruthy();
  node("Processor").focus();
  fireEvent.keyDown(node("Processor"), { key: "Escape" });
  expect(onLevelChange).toHaveBeenLastCalledWith("", expect.objectContaining({ source: "user" }));
  expect(screen.getByText("Model")).toBeTruthy();
});

test("Blueprint double-click on a group opens it; Overview in the breadcrumb returns", async () => {
  const { container } = wrap(<Blueprint />);
  fireEvent.doubleClick(container.querySelector('[data-group-id="renderer"]')!);
  expect(within(screen.getByRole("navigation", { name: "Diagram level" })).getByText("Renderer")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Overview" }));
  expect(screen.queryByRole("navigation", { name: "Diagram level" })).toBeNull();
});

test("Blueprint nodes: click reports the id, one tab stop, arrow keys move by position", async () => {
  const onNodeClick = vi.fn();
  wrap(<Blueprint onNodeClick={onNodeClick} />);
  await userEvent.click(node("Registry"));
  expect(onNodeClick).toHaveBeenCalledWith("registry");
  const stops = [...document.querySelectorAll<HTMLElement>("[data-bp-id]")].filter((el) => el.tabIndex === 0);
  expect(stops).toHaveLength(1);
  node("Model").focus();
  fireEvent.keyDown(node("Model"), { key: "ArrowDown" });
  expect(document.activeElement).toBe(node("A2UI SDK"));
  fireEvent.keyDown(node("A2UI SDK"), { key: "ArrowRight" });
  expect(document.activeElement).toBe(node("SSE stream"));
});

test("Blueprint zoom keys and buttons change the scale; fit returns to it", async () => {
  wrap(<Blueprint />);
  const percent = () => screen.getAllByText(/^\d+%$/)[0].textContent;
  const start = percent();
  await userEvent.click(screen.getByRole("button", { name: "Zoom in" }));
  expect(percent()).not.toBe(start);
  await userEvent.click(screen.getByRole("button", { name: "Fit to view" }));
  expect(percent()).toBe(start);
  node("Model").focus();
  fireEvent.keyDown(node("Model"), { key: "-" });
  expect(Number(percent()!.slice(0, -1))).toBeLessThan(Number(start!.slice(0, -1)));
});

test("Blueprint without flows has no step bar; without groups no group words", () => {
  const nodes: BlueprintNode[] = [{ id: "a", label: "API" }, { id: "b", label: "Queue", kind: "stream" }];
  const edges: BlueprintEdge[] = [{ from: "a", to: "b", label: "publish", kind: "async" }];
  const groups: BlueprintGroup[] = [];
  const { container } = wrap(<Blueprint title="Two boxes" nodes={nodes} edges={edges} groups={groups} />);
  expect(screen.queryByRole("button", { name: "Next step" })).toBeNull();
  expect(container.textContent).toContain("2 nodes · drag to pan");
  expect(container.textContent).not.toContain("group");
  expect(container.querySelector('[data-edge="n:a>n:b"]')!.getAttribute("stroke-dasharray")).toBe("5 5");
});

test("Blueprint flow menu picks another flow and restarts it", async () => {
  const onFlowChange = vi.fn();
  wrap(<Blueprint onFlowChange={onFlowChange} />);
  await userEvent.click(screen.getByRole("button", { name: "Flow: Render a reply" }));
  await userEvent.click(await screen.findByRole("menuitemradio", { name: "Send an answer" }));
  expect(onFlowChange).toHaveBeenCalledWith("answer", expect.objectContaining({ source: "user" }));
  expect(screen.getByText("Step 1 of 2")).toBeTruthy();
});

/* ---------------------------------------------------------------- Question */

const OPTIONS: QuestionOption[] = [
  { id: "a", label: "Alpha", description: "First way", pros: ["Fast"], cons: ["Risky"], recommended: true, effort: "low" },
  { id: "b", label: "Beta", description: "Second way" },
];

test("Question: one answer, the recommendation starred, trade-offs on the open row, Send answers and collapses", async () => {
  const onSubmit = vi.fn();
  const onValueChange = vi.fn();
  wrap(<Question title="Pick one" options={OPTIONS} onSubmit={onSubmit} onValueChange={onValueChange} />);
  const group = screen.getByRole("radiogroup", { name: "Pick one" });
  const [alpha, beta] = within(group).getAllByRole("radio");
  expect(screen.getByText("Nothing picked yet")).toBeTruthy();
  expect((screen.getByRole("button", { name: "Send answer" }) as HTMLButtonElement).disabled).toBe(true);
  // The recommended row starts open.
  expect(screen.getByText("Fast")).toBeTruthy();
  expect(alpha.closest("[data-option-id]")!.textContent).toContain("Recommended");
  await userEvent.click(beta);
  expect(onValueChange).toHaveBeenLastCalledWith(["b"], expect.objectContaining({ source: "user" }));
  expect(screen.getByText("1 picked · not sent yet")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Send answer" }));
  expect(onSubmit).toHaveBeenCalledWith(["b"], undefined);
  expect(screen.getByText("Answered")).toBeTruthy();
  expect(screen.queryByRole("radiogroup")).toBeNull();
  expect(screen.getByText("Beta")).toBeTruthy(); // the answer badge
  await userEvent.click(screen.getByRole("button", { name: "Expand question" }));
  expect(screen.getAllByRole("radio").every((r) => (r as HTMLButtonElement).disabled)).toBe(true);
});

test("Question: a row's chevron opens and closes its trade-offs", async () => {
  wrap(<Question title="Pick one" options={OPTIONS} />);
  expect(screen.queryByText("Second way", { selector: "p" })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Show trade-offs: Beta" }));
  expect(screen.getByText("Second way", { selector: "p" })).toBeTruthy();
  expect(screen.queryByText("Fast")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Hide trade-offs: Beta" }));
  expect(screen.queryByText("Second way", { selector: "p" })).toBeNull();
});

test("Question: Other takes free text and picks itself; Send waits for the text; Enter sends", async () => {
  const onSubmit = vi.fn();
  wrap(<Question title="Pick one" options={OPTIONS} allowOther onSubmit={onSubmit} />);
  await userEvent.click(screen.getByRole("radio", { name: "Other" }));
  expect((screen.getByRole("button", { name: "Send answer" }) as HTMLButtonElement).disabled).toBe(true);
  await userEvent.type(screen.getByRole("textbox", { name: "Your own answer" }), "Gamma{Enter}");
  expect(onSubmit).toHaveBeenCalledWith(["other"], "Gamma");
});

test("Question: Tell me more is its own answer, and several answers use checkboxes", async () => {
  const onValueChange = vi.fn();
  wrap(<Question title="Pick any" multiple options={OPTIONS} allowMore defaultValue={["a"]} onValueChange={onValueChange} />);
  const boxes = screen.getAllByRole("checkbox");
  expect(boxes.map((b) => b.getAttribute("aria-checked"))).toEqual(["true", "false", "false"]);
  await userEvent.click(boxes[1]);
  expect(onValueChange).toHaveBeenLastCalledWith(["a", "b"], expect.objectContaining({ source: "user" }));
  expect(screen.getByText("2 picked")).toBeTruthy();
  await userEvent.click(screen.getByRole("checkbox", { name: "Tell me more" }));
  expect(onValueChange).toHaveBeenLastCalledWith(["more"], expect.objectContaining({ source: "user" }));
  expect(screen.getByText("Tell me more · not sent yet")).toBeTruthy();
});

test("Question: picking Tell me more opens its field, typing writes moreText, Send reads Ask, Enter sends", async () => {
  const onSubmit = vi.fn();
  const onMoreTextChange = vi.fn();
  wrap(<Question title="Pick one" options={OPTIONS} allowMore morePlaceholder="What should omp explain?" onMoreTextChange={onMoreTextChange} onSubmit={onSubmit} />);
  expect(screen.queryByRole("textbox", { name: "What should the agent explain?" })).toBeNull();
  expect(screen.getByRole("button", { name: "Send answer" })).toBeTruthy();
  await userEvent.click(screen.getByRole("radio", { name: "Tell me more" }));
  const field = screen.getByRole("textbox", { name: "What should the agent explain?" }) as HTMLInputElement;
  expect(field.placeholder).toBe("What should omp explain?");
  expect(screen.getByRole("button", { name: "Ask" })).toBeTruthy();
  await userEvent.type(field, "Why?");
  expect(onMoreTextChange).toHaveBeenLastCalledWith("Why?", expect.objectContaining({ source: "user" }));
  await userEvent.type(field, "{Enter}");
  expect(onSubmit).toHaveBeenCalledWith(["more"], undefined);
});

test("Question: picking an option instead closes the Tell me more field and Send reads Send answer again", async () => {
  wrap(<Question title="Pick one" options={OPTIONS} allowMore defaultValue={["more"]} defaultMoreText="Why?" />);
  expect((screen.getByRole("textbox", { name: "What should the agent explain?" }) as HTMLInputElement).value).toBe("Why?");
  await userEvent.click(screen.getAllByRole("radio")[0]);
  expect(screen.queryByRole("textbox", { name: "What should the agent explain?" })).toBeNull();
  expect(screen.getByRole("button", { name: "Send answer" })).toBeTruthy();
});

test("Question: submitLabel names the send button, and Tell me more still reads Ask", async () => {
  const onSubmit = vi.fn();
  wrap(<Question title="Pick one" options={OPTIONS} allowMore defaultValue={["a"]} submitLabel="Ship it" onSubmit={onSubmit} />);
  await userEvent.click(screen.getByRole("radio", { name: "Tell me more" }));
  expect(screen.queryByRole("button", { name: "Ship it" })).toBeNull();
  expect(screen.getByRole("button", { name: "Ask" })).toBeTruthy();
  await userEvent.click(screen.getAllByRole("radio")[0]);
  await userEvent.click(screen.getByRole("button", { name: "Ship it" }));
  expect(onSubmit).toHaveBeenCalledWith(["a"], undefined);
});

test("Question: Cmd+Enter sends from anywhere; sending shows Send busy; disabled locks the rows", async () => {
  const onSubmit = vi.fn();
  const { rerender } = wrap(<Question title="Pick one" options={OPTIONS} defaultValue={["a"]} status="open" onSubmit={onSubmit} />);
  fireEvent.keyDown(screen.getAllByRole("radio")[0], { key: "Enter", metaKey: true });
  expect(onSubmit).toHaveBeenCalledWith(["a"], undefined);
  rerender(<HorizonProvider><Question title="Pick one" options={OPTIONS} defaultValue={["a"]} status="sending" /></HorizonProvider>);
  expect(screen.getByRole("button", { name: "Send answer" }).getAttribute("aria-busy")).toBe("true");
  expect(screen.getByText("Sending…")).toBeTruthy();
  rerender(<HorizonProvider><Question title="Pick one" options={OPTIONS} defaultValue={["a"]} disabled /></HorizonProvider>);
  expect(screen.getAllByRole("radio").every((r) => (r as HTMLButtonElement).disabled)).toBe(true);
});

test("Question: the thread shows, and a reply shows at once until the thread changes", async () => {
  const onReply = vi.fn();
  const thread = [{ author: "Agent", agent: true, text: "Use `retry.ts`." }];
  const { rerender } = wrap(<Question title="Pick one" options={OPTIONS} thread={thread} onReply={onReply} />);
  expect(screen.getByText("retry.ts").tagName).toBe("CODE");
  await userEvent.type(screen.getByRole("textbox", { name: "Reply to the agent" }), "Why?{Enter}");
  expect(onReply).toHaveBeenCalledWith("Why?");
  expect(screen.getByText("Why?")).toBeTruthy();
  rerender(<HorizonProvider><Question title="Pick one" options={OPTIONS} thread={[...thread, { author: "You", text: "Why, exactly?" }]} onReply={onReply} /></HorizonProvider>);
  expect(screen.queryByText("Why?")).toBeNull();
  expect(screen.getByText("Why, exactly?")).toBeTruthy();
});

/* ---------------------------------------------------------------- ReviewFinding */

test("ReviewFinding shows the open finding: badge, location, flagged lines, fix counts; the rest in a list", () => {
  const { container } = wrap(<ReviewFinding />);
  const card = screen.getByRole("article", { name: "A retry can charge the card twice" });
  expect(within(card).getByText("Blocker")).toBeTruthy();
  expect(within(card).getAllByText("src/payments/retry.ts:43–45").length).toBeGreaterThan(0);
  expect(card.querySelectorAll("[data-flagged]")).toHaveLength(3);
  expect(within(card).getByText("+2")).toBeTruthy();
  expect(within(card).getByText("−1")).toBeTruthy();
  expect(card.querySelectorAll('[data-diff="add"]')).toHaveLength(2);
  expect(screen.getByText("4 more findings in retry.ts")).toBeTruthy();
  expect(screen.getByText("1 resolved")).toBeTruthy();
  expect(container.querySelector('[data-finding-id="catch"] s')!.textContent).toContain("catch swallows errors");
});

test("ReviewFinding: Apply fix resolves in place and Reopen brings it back; Dismiss too", async () => {
  const onApplyFix = vi.fn(), onReopen = vi.fn(), onDismiss = vi.fn();
  wrap(<ReviewFinding onApplyFix={onApplyFix} onReopen={onReopen} onDismiss={onDismiss} />);
  await userEvent.click(screen.getByRole("button", { name: "Apply fix" }));
  expect(onApplyFix).toHaveBeenCalledWith("double-charge");
  expect(screen.queryByRole("article")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Reopen: A retry can charge the card twice" }));
  expect(onReopen).toHaveBeenCalledWith("double-charge");
  await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
  expect(onDismiss).toHaveBeenCalledWith("double-charge");
  expect(screen.getByText("Dismissed")).toBeTruthy();
});

test("ReviewFinding: a controlled status wins once it changes; applying shows Apply fix busy", async () => {
  const one: Finding[] = [{ ...DEMO_FINDINGS[0], status: "open" }];
  const { rerender } = wrap(<ReviewFinding findings={one} />);
  await userEvent.click(screen.getByRole("button", { name: "Apply fix" }));
  expect(screen.queryByRole("article")).toBeNull(); // shown at once
  rerender(<HorizonProvider><ReviewFinding findings={[{ ...one[0], status: "applying" }]} /></HorizonProvider>);
  expect(screen.getByRole("button", { name: "Apply fix" }).getAttribute("aria-busy")).toBe("true");
  expect((screen.getByRole("button", { name: "Dismiss" }) as HTMLButtonElement).disabled).toBe(true);
});

test("ReviewFinding: Reply opens a field; Enter sends and shows the reply; Escape closes it", async () => {
  const onReply = vi.fn();
  wrap(<ReviewFinding onReply={onReply} />);
  await userEvent.click(screen.getByRole("button", { name: "Reply" }));
  const field = screen.getByRole("textbox", { name: "Reply to: A retry can charge the card twice" });
  expect(document.activeElement).toBe(field);
  await userEvent.type(field, "Refunds too?{Enter}");
  expect(onReply).toHaveBeenCalledWith("double-charge", "Refunds too?");
  expect(screen.getByText("Refunds too?")).toBeTruthy();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("textbox")).toBeNull();
});

test("ReviewFinding: choosing a finding in the list opens it; active is controllable", async () => {
  const onActiveChange = vi.fn();
  wrap(<ReviewFinding onActiveChange={onActiveChange} />);
  await userEvent.click(screen.getByRole("button", { name: /^Major: Backoff ignores/ }));
  expect(onActiveChange).toHaveBeenCalledWith("retry-after", expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("article", { name: "Backoff ignores the gateway's Retry-After header" })).toBeTruthy();
  expect(screen.getByRole("button", { name: /^Blocker: A retry can charge/ })).toBeTruthy();
  act(() => { (document.activeElement as HTMLElement | null)?.blur(); });
});

test("ReviewFinding copies the fixed code", async () => {
  const writeText = vi.fn((_text: string) => Promise.resolve());
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  wrap(<ReviewFinding />);
  // fireEvent, not userEvent: userEvent installs its own clipboard.
  fireEvent.click(screen.getByRole("button", { name: "Copy fix" }));
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining("const key = req.idempotencyKey ?? randomUUID();"));
  expect(writeText.mock.calls[0][0]).not.toContain("        timeout: 4_000,\n");
  expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
});
