import { useState } from "react";
import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DEMO_INSIGHTS } from "../../src/components/ai/fixtures";
import { WorkflowGraph, InsightCarousel, ParameterPanel, DecisionCard, AgentLiveView, HorizonProvider } from "../../src";

test("WorkflowGraph renders nodes and edges", () => {
  const { container } = render(<WorkflowGraph nodes={[{ id: "a", label: "Start" }, { id: "b", label: "End" }]} edges={[{ from: "a", to: "b" }]} />);
  expect(screen.getByText("Start")).toBeTruthy();
  expect(container.querySelectorAll("svg path[data-edge]")).toHaveLength(1);
});

test("WorkflowGraph node click", async () => {
  const onNodeClick = vi.fn();
  render(<WorkflowGraph onNodeClick={onNodeClick} />);
  await userEvent.click(screen.getAllByRole("button")[0]);
  expect(onNodeClick).toHaveBeenCalled();
});

test("WorkflowGraph lays nodes out by longest-path rank, centred per rank", () => {
  render(<WorkflowGraph
    nodes={[{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }, { id: "d", label: "D" }]}
    edges={[{ from: "a", to: "b" }, { from: "a", to: "d" }, { from: "b", to: "c" }, { from: "c", to: "d" }]}
  />);
  const pos = (label: string) => {
    const el = screen.getByText(label).closest<HTMLElement>("[data-node-id]")!;
    return { x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: parseFloat(el.style.width) };
  };
  // d is reachable through a-b-c, so it sits on rank 3 (below c), not rank 1 beside b.
  expect(pos("A").y).toBeLessThan(pos("B").y);
  expect(pos("B").y).toBeLessThan(pos("C").y);
  expect(pos("C").y).toBeLessThan(pos("D").y);
  expect(pos("A").x).toBe(pos("B").x);
});

test("WorkflowGraph horizontal direction ranks along x", () => {
  render(<WorkflowGraph direction="horizontal" nodes={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} edges={[{ from: "a", to: "b" }]} />);
  const left = (l: string) => parseFloat(screen.getByText(l).closest<HTMLElement>("[data-node-id]")!.style.left);
  expect(left("A")).toBeLessThan(left("B"));
});

test("WorkflowGraph siblings share a rank and are centred around the parent", () => {
  render(<WorkflowGraph nodes={[{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }]} edges={[{ from: "a", to: "b" }, { from: "a", to: "c" }]} />);
  const box = (l: string) => { const s = screen.getByText(l).closest<HTMLElement>("[data-node-id]")!.style; return { x: parseFloat(s.left), y: parseFloat(s.top), w: parseFloat(s.width) }; };
  expect(box("B").y).toBe(box("C").y);
  expect(box("B").x).toBeLessThan(box("C").x);
  const mid = (box("B").x + box("C").x + box("C").w) / 2;
  expect(mid).toBeCloseTo(box("A").x + box("A").w / 2, 1);
});

test("WorkflowGraph ignores edges to unknown nodes and survives cycles", () => {
  const { container } = render(<WorkflowGraph nodes={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} edges={[{ from: "a", to: "b" }, { from: "b", to: "a" }, { from: "a", to: "zzz" }]} />);
  expect(container.querySelectorAll("svg path[data-edge]")).toHaveLength(2);
});

test("WorkflowGraph edges into a running node animate; others do not", () => {
  const { container } = render(<WorkflowGraph
    nodes={[{ id: "a", label: "A", status: "done" }, { id: "b", label: "B", status: "running" }, { id: "c", label: "C" }]}
    edges={[{ from: "a", to: "b" }, { from: "b", to: "c" }]}
  />);
  const edges = container.querySelectorAll("path[data-edge]");
  expect(edges[0].getAttribute("data-flowing")).toBe("true");
  expect(edges[0].getAttribute("class")).toContain("hz-animate-flow");
  expect(edges[1].getAttribute("data-flowing")).toBeNull();
});

test("WorkflowGraph edge animation is off under reduced motion", () => {
  const { container } = render(
    <HorizonProvider reducedMotion>
      <WorkflowGraph nodes={[{ id: "a", label: "A" }, { id: "b", label: "B", status: "running" }]} edges={[{ from: "a", to: "b" }]} />
    </HorizonProvider>,
  );
  expect(container.querySelector("path[data-edge]")!.getAttribute("class") ?? "").not.toContain("hz-animate-flow");
});

test("WorkflowGraph is one tab stop and arrows follow the graph direction", async () => {
  render(<WorkflowGraph />);
  const nodes = screen.getAllByRole("button");
  expect(nodes.filter((n) => n.tabIndex === 0)).toHaveLength(1);
  nodes[0].focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(screen.getByText("Review agent").closest("button"));
  await userEvent.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(nodes[0]);
});

test("WorkflowGraph horizontal uses left/right along ranks and up/down between siblings", async () => {
  render(<WorkflowGraph direction="horizontal" />);
  screen.getByText("Tests pass?").closest("button")!.focus();
  await userEvent.keyboard("{ArrowRight}");
  const first = document.activeElement as HTMLElement;
  expect(first.textContent).toMatch(/Merge|Request changes/);
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).not.toBe(first);
  await userEvent.keyboard("{ArrowLeft}");
  expect(document.activeElement).toBe(screen.getByText("Tests pass?").closest("button"));
});

test("WorkflowGraph node aria-describedby lists its next nodes and status is text", () => {
  render(<WorkflowGraph />);
  const cond = screen.getByText("Tests pass?").closest("button")!;
  const desc = cond.getAttribute("aria-describedby")!;
  expect(document.getElementById(desc)!.textContent).toBe("Next: Merge (yes), Request changes (no)");
  const merge = screen.getByText("Merge").closest("button")!;
  expect(document.getElementById(merge.getAttribute("aria-describedby")!)!.textContent).toBe("No next steps");
  expect(screen.getByText("Review agent").closest("button")!.textContent).toContain("Running");
});

test("InsightCarousel paginates", async () => {
  render(<InsightCarousel pageSize={3} />);
  const first = screen.getAllByRole("article").map((a) => a.textContent);
  await userEvent.click(screen.getByRole("button", { name: /next/i }));
  expect(screen.getAllByRole("article").map((a) => a.textContent)).not.toEqual(first);
});

test("InsightCarousel pager: page text, dots, disabled ends, uneven last page", async () => {
  render(<InsightCarousel pageSize={4} />);
  expect(screen.getByText("Page 1 of 2")).toBeTruthy();
  expect(screen.getAllByRole("article")).toHaveLength(4);
  const prev = screen.getByRole("button", { name: /previous/i }) as HTMLButtonElement;
  expect(prev.disabled).toBe(true);
  await userEvent.click(screen.getByRole("button", { name: /go to page 2/i }));
  expect(screen.getByText("Page 2 of 2")).toBeTruthy();
  expect(screen.getAllByRole("article")).toHaveLength(2);
  expect((screen.getByRole("button", { name: /next/i }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByRole("button", { name: /go to page 2/i }).getAttribute("aria-current")).toBe("true");
  await userEvent.click(prev);
  expect(screen.getByText("Page 1 of 2")).toBeTruthy();
});

test("InsightCarousel page is controllable", async () => {
  const onPageChange = vi.fn();
  render(<InsightCarousel insights={DEMO_INSIGHTS} page={1} onPageChange={onPageChange} />);
  expect(screen.getByText("Page 2 of 2")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: /previous/i }));
  expect(onPageChange).toHaveBeenCalledWith(0, expect.objectContaining({ source: "user" }));
  expect(screen.getByText("Page 2 of 2")).toBeTruthy();
});

test("InsightCarousel hides the pager for one page and renders optional fields", () => {
  render(<InsightCarousel pageSize={9} insights={[{ id: "x", title: "Queue depth", value: "12", body: "Two stuck jobs" }]} />);
  expect(screen.queryByRole("button", { name: /next/i })).toBeNull();
  expect(screen.getByText("Two stuck jobs")).toBeTruthy();
});

test("InsightCarousel slide animation only after a page change and never under reduced motion", async () => {
  const { container, unmount } = render(<InsightCarousel />);
  expect(container.querySelector("[data-page-body]")!.className).not.toContain("hz-animate");
  await userEvent.click(screen.getByRole("button", { name: /next/i }));
  expect(container.querySelector("[data-page-body]")!.className).toContain("hz-animate-slide-up");
  unmount();
  const r = render(<HorizonProvider reducedMotion><InsightCarousel /></HorizonProvider>);
  await userEvent.click(screen.getByRole("button", { name: /next/i }));
  expect(r.container.querySelector("[data-page-body]")!.className).not.toContain("hz-animate");
});

test("ParameterPanel reset", async () => {
  const onReset = vi.fn();
  render(<ParameterPanel onReset={onReset} />);
  await userEvent.click(screen.getByRole("button", { name: /reset/i }));
  expect(onReset).toHaveBeenCalled();
});

test("ParameterPanel shows formatted live values and reports changes", async () => {
  const onChange = vi.fn();
  render(<ParameterPanel onChange={onChange} />);
  expect(screen.getByText("0.70")).toBeTruthy();
  expect(screen.getByText("4,096")).toBeTruthy();
  const slider = screen.getByRole("slider", { name: "Temperature" });
  slider.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(onChange).toHaveBeenCalledWith("temperature", expect.any(Number));
  expect(screen.queryByText("0.70")).toBeNull();
  await userEvent.click(screen.getByRole("switch", { name: /stream responses/i }));
  expect(onChange).toHaveBeenCalledWith("stream", false);
});

test("ParameterPanel reset restores the panel values", async () => {
  render(<ParameterPanel />);
  const slider = screen.getByRole("slider", { name: "Temperature" });
  slider.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(screen.queryByText("0.70")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: /reset/i }));
  expect(screen.getByText("0.70")).toBeTruthy();
});

test("ParameterPanel is controlled through fields and options", async () => {
  function Host() {
    const [t, setT] = useState(1);
    const [on, setOn] = useState(false);
    return <ParameterPanel
      fields={[{ id: "t", label: "Temperature", min: 0, max: 2, step: 0.5, value: t, hint: "Higher is more varied" }]}
      options={[{ id: "o", label: "Stream", checked: on }]}
      onChange={(id, v) => (id === "t" ? setT(v as number) : setOn(v as boolean))}
    />;
  }
  render(<Host />);
  expect(screen.getByText("1.0")).toBeTruthy();
  expect(screen.getByText("Higher is more varied")).toBeTruthy();
  screen.getByRole("slider").focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(screen.getByText("1.5")).toBeTruthy();
  await userEvent.click(screen.getByRole("switch"));
  expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
});

test("DecisionCard confirm selected", async () => {
  const onConfirm = vi.fn();
  render(<DecisionCard onConfirm={onConfirm} />);
  await userEvent.click(screen.getByRole("button", { name: /confirm/i }));
  expect(onConfirm).toHaveBeenCalledWith(expect.any(String));
});

test("DecisionCard is a radiogroup of cards with the recommended one preselected", async () => {
  const onConfirm = vi.fn();
  render(<DecisionCard onConfirm={onConfirm} />);
  const group = screen.getByRole("radiogroup", { name: "How should I fix the flaky test?" });
  const radios = within(group).getAllByRole("radio");
  expect(radios).toHaveLength(3);
  const rec = radios.find((r) => r.getAttribute("aria-checked") === "true")!;
  expect(rec.closest("[data-option-id]")!.textContent).toContain("Recommended");
  expect(rec.getAttribute("aria-labelledby")).toBeTruthy();
  expect(rec.getAttribute("aria-describedby")).toBeTruthy();
  rec.focus();
  // Radix moves focus on a timer and checks the radio only while the arrow key is still held.
  await userEvent.keyboard("{ArrowDown>}");
  await waitFor(() => expect(rec.getAttribute("aria-checked")).toBe("false"));
  await userEvent.keyboard("{/ArrowDown}");
  expect(radios.filter((r) => r.getAttribute("aria-checked") === "true")).toHaveLength(1);
  await userEvent.click(screen.getByRole("button", { name: /confirm/i }));
  expect(onConfirm).toHaveBeenCalledWith(expect.not.stringMatching(rec.closest("[data-option-id]")!.getAttribute("data-option-id")!));
});

test("DecisionCard value is controllable and lists pros and cons", async () => {
  const onValueChange = vi.fn();
  render(<DecisionCard value="retry" onValueChange={onValueChange} options={[
    { id: "retry", title: "Retry", description: "Run it again", pros: ["Fast"], cons: ["Hides the bug"], effort: "low" },
    { id: "fix", title: "Fix", description: "Find the cause", effort: "high", recommended: true },
  ]} />);
  const [retry, fix] = screen.getAllByRole("radio");
  expect(retry.getAttribute("aria-checked")).toBe("true");
  expect(screen.getByText("Hides the bug")).toBeTruthy();
  expect(screen.getByText("Low effort")).toBeTruthy();
  await userEvent.click(fix);
  expect(onValueChange).toHaveBeenCalledWith("fix", expect.objectContaining({ source: "user" }));
  expect(retry.getAttribute("aria-checked")).toBe("true");
});

test("AgentLiveView controls", async () => {
  const onStop = vi.fn();
  render(<AgentLiveView onStop={onStop} />);
  expect(screen.getByText("LIVE")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: /stop/i }));
  expect(onStop).toHaveBeenCalled();
});

test("AgentLiveView pause and take over", async () => {
  const onPause = vi.fn(), onTakeOver = vi.fn();
  render(<AgentLiveView onPause={onPause} onTakeOver={onTakeOver} />);
  await userEvent.click(screen.getByRole("button", { name: /pause/i }));
  await userEvent.click(screen.getByRole("button", { name: /take over/i }));
  expect(onPause).toHaveBeenCalled();
  expect(onTakeOver).toHaveBeenCalled();
});

test("AgentLiveView shows LIVE only while working and disables controls when done", () => {
  render(<AgentLiveView state="done" />);
  expect(screen.queryByText("LIVE")).toBeNull();
  expect((screen.getByRole("button", { name: /stop/i }) as HTMLButtonElement).disabled).toBe(true);
});

test("AgentLiveView log lists entries and announces only the newest, once", () => {
  const log = [{ time: "10:00", text: "Opened the page" }, { time: "10:01", text: "Clicked Save" }];
  const { rerender } = render(<AgentLiveView log={log} />);
  const list = screen.getByRole("list", { name: "Action log" });
  expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  const status = () => screen.getAllByRole("status").find((s) => s.getAttribute("data-announce") !== null)!;
  expect(status().textContent).toBe("Clicked Save");
  expect(list.getAttribute("aria-live")).toBeNull();
  rerender(<AgentLiveView log={[...log, { time: "10:02", text: "Saved the draft" }]} />);
  expect(status().textContent).toBe("Saved the draft");
});

test("AgentLiveView cursor and log motion are off under reduced motion", () => {
  const { container, unmount } = render(<AgentLiveView />);
  expect(container.querySelector("[data-cursor]")!.className).toContain("hz-animate-cursor");
  unmount();
  const r = render(<HorizonProvider reducedMotion><AgentLiveView /></HorizonProvider>);
  expect(r.container.querySelector("[data-cursor]")!.className).not.toContain("hz-animate-cursor");
  expect(r.container.querySelector("[data-live-dot]")!.className).not.toContain("hz-live-dot");
});

test("AgentLiveView renders a custom frame and progress", () => {
  render(<AgentLiveView frame={<div>Custom screen</div>} progress={80} task="Filing the report" agentName="Apollo" />);
  expect(screen.getByText("Custom screen")).toBeTruthy();
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("80");
});

test("ParameterPanel: a host that changes a field value wins over the user's edit", async () => {
  const field = (value: number) => [{ id: "t", label: "Temperature", min: 0, max: 2, step: 0.5, value }];
  const { rerender } = render(<ParameterPanel fields={field(1)} options={[]} />);
  screen.getByRole("slider").focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(screen.getByText("1.5")).toBeTruthy();
  rerender(<ParameterPanel fields={field(0.5)} options={[]} />);
  expect(screen.getByText("0.5")).toBeTruthy();
});

test("Slider exposes the formatted value as aria-valuetext", () => {
  render(<ParameterPanel />);
  expect(screen.getByRole("slider", { name: "Max tokens" }).getAttribute("aria-valuetext")).toBe("4,096");
});

const BACK_EDGE = { nodes: [{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }], edges: [{ from: "a", to: "b" }, { from: "b", to: "c" }, { from: "c", to: "a", label: "retry" }] };
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

test.each(["vertical", "horizontal"] as const)("WorkflowGraph %s: a back edge stays inside the svg", (direction) => {
  const { container } = render(<WorkflowGraph direction={direction} {...BACK_EDGE} />);
  const svg = container.querySelector("svg")!;
  const w = Number(svg.getAttribute("width")), h = Number(svg.getAttribute("height"));
  for (const path of container.querySelectorAll("path[data-edge]")) {
    const n = numbers(path.getAttribute("d")!);
    for (let i = 0; i < n.length; i += 2) {
      expect(n[i]).toBeGreaterThanOrEqual(0);
      expect(n[i]).toBeLessThanOrEqual(w);
      expect(n[i + 1]).toBeGreaterThanOrEqual(0);
      expect(n[i + 1]).toBeLessThanOrEqual(h);
    }
  }
  const label = container.querySelector<HTMLElement>("[data-edge-label]")!;
  expect(parseFloat(label.style.left)).toBeGreaterThan(0);
  expect(parseFloat(label.style.top)).toBeGreaterThan(0);
  expect(parseFloat(label.style.left)).toBeLessThan(w);
  expect(parseFloat(label.style.top)).toBeLessThan(h);
});

test("WorkflowGraph: labelled edges into one node get distinct label positions", () => {
  const { container } = render(<WorkflowGraph
    nodes={[{ id: "a", label: "A" }, { id: "b", label: "B" }, { id: "c", label: "C" }, { id: "d", label: "D" }]}
    edges={[{ from: "a", to: "b" }, { from: "a", to: "c" }, { from: "b", to: "d", label: "ok" }, { from: "c", to: "d", label: "green" }]}
  />);
  const spots = [...container.querySelectorAll<HTMLElement>("[data-edge-label]")].map((l) => `${l.style.left},${l.style.top}`);
  expect(spots).toHaveLength(2);
  expect(new Set(spots).size).toBe(2);
});

test("WorkflowGraph: duplicate edges do not collide on keys and next spans are hidden", () => {
  const err = vi.spyOn(console, "error").mockImplementation(() => {});
  const { container } = render(<WorkflowGraph nodes={[{ id: "a", label: "A" }, { id: "b", label: "B" }]} edges={[{ from: "a", to: "b" }, { from: "a", to: "b", label: "again" }]} />);
  expect(err).not.toHaveBeenCalled();
  err.mockRestore();
  expect(container.querySelectorAll("path[data-edge]")).toHaveLength(2);
  expect(container.querySelector("[id*=next-a]")!.hasAttribute("hidden")).toBe(true);
});

test("WorkflowGraph default node details are not truncated", () => {
  render(<WorkflowGraph />);
  for (const t of ["Reading 6 files", "Billing tests", "Squash into main", "Comment on PR"]) expect(screen.getByText(t)).toBeTruthy();
});

test("InsightCarousel moves focus to the current dot when the pressed button disables", async () => {
  render(<InsightCarousel />);
  await userEvent.click(screen.getByRole("button", { name: /next/i }));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: /go to page 2/i }));
  await userEvent.click(screen.getByRole("button", { name: /previous/i }));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: /go to page 1/i }));
});

const fill = (c: HTMLElement) => c.querySelector('[role="progressbar"] > div')!.className;
test("AgentLiveView cursor and progress are neutral unless the agent is thinking or acting", () => {
  for (const state of ["done", "idle", "error", "waiting"] as const) {
    const { container, unmount } = render(<AgentLiveView state={state} />);
    const cursor = container.querySelector("[data-cursor]")!.className;
    expect(cursor).not.toContain("hz-animate-cursor");
    expect(cursor).not.toContain("bg-hz-ai");
    expect(cursor).not.toContain("shadow-hz-ai-glow");
    expect(fill(container)).not.toContain("bg-hz-ai");
    unmount();
  }
  for (const state of ["thinking", "acting"] as const) {
    const { container, unmount } = render(<AgentLiveView state={state} />);
    expect(container.querySelector("[data-cursor]")!.className).toContain("hz-animate-cursor");
    expect(fill(container)).toContain("bg-hz-ai");
    unmount();
  }
});

test("AgentLiveView log keeps entry nodes when a capped log shifts, and animates the new newest", () => {
  const e = (n: number) => ({ time: `10:0${n}`, text: `Step ${n}` });
  const { container, rerender } = render(<AgentLiveView log={[e(1), e(2), e(3)]} />);
  const second = container.querySelectorAll("ol li")[1];
  rerender(<AgentLiveView log={[e(2), e(3), e(4)]} />);
  const items = container.querySelectorAll("ol li");
  expect(items[0]).toBe(second);
  expect(items[2].className).toContain("hz-animate-slide-up");
  expect(items[1].className).not.toContain("hz-animate-slide-up");
});

test("DecisionCard: radio name and description carry the badge, effort, pros and cons as text", () => {
  render(<DecisionCard />);
  const rec = screen.getAllByRole("radio")[0];
  const text = (attr: string) => rec.getAttribute(attr)!.split(" ").map((id) => document.getElementById(id)!.textContent).join(" | ");
  expect(text("aria-labelledby")).toBe("Inject a fake clock");
  const d = text("aria-describedby");
  expect(d).toContain("Recommended");
  expect(d).toContain("Medium effort");
  expect(d).toContain("The test waits on the real clock");
  expect(d).toContain("Gains");
  expect(d).toContain("Fixes the cause, not the symptom");
  expect(d).toContain("Costs");
  expect(d).toContain("Touches InvoiceService's constructor");
  expect(d.indexOf("Recommended")).toBeLessThan(d.indexOf("The test waits"));
  expect(rec.closest("[data-option-id]")!.querySelector("ul[aria-label]")).toBeNull();
});
