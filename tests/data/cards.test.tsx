import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { Card, Stat, Sparkline, PropertyGrid, Timeline } from "../../src";

test("Card elevation maps to shadow level", () => {
  const { container } = render(<Card elevation={3} title="Deploy" />);
  expect(container.innerHTML).toContain("shadow-hz-3");
  expect(screen.getByText("Deploy")).toBeTruthy();
});

test("Card elevation 0 is a hairline, forwards ref and className", () => {
  const ref = createRef<HTMLDivElement>();
  const { container } = render(<Card ref={ref} elevation={0} className="x-extra" title="Flat" />);
  expect(container.innerHTML).toContain("ring-hz-line");
  expect(container.innerHTML).not.toContain("shadow-hz-");
  expect(ref.current).toBe(container.firstElementChild);
  expect(ref.current!.className).toContain("x-extra");
});

test("interactive Card lifts one level and is focusable", () => {
  const { container } = render(<Card interactive elevation={1} title="Open" />);
  const el = container.firstElementChild as HTMLElement;
  expect(el.className).toContain("hover:shadow-hz-2");
  expect(el.tabIndex).toBe(0);
});

test("Stat renders label, value and delta", () => {
  render(<Stat label="Latency" value="182 ms" delta={-4} />);
  expect(screen.getByText("Latency")).toBeTruthy();
  expect(screen.getByText("182 ms")).toBeTruthy();
  expect(screen.getByText("4.0%")).toBeTruthy();
});

test("Sparkline draws a path for the data", () => {
  const { container } = render(<Sparkline data={[1, 3, 2, 5]} />);
  const d = container.querySelector("path[stroke]:not([stroke='none'])")!.getAttribute("d")!;
  expect(d.startsWith("M")).toBe(true);
  expect(d.split(/[ML]/).filter(Boolean)).toHaveLength(4);
});

test("Sparkline gradient ids are unique per instance", () => {
  const { container } = render(<><Sparkline /><Sparkline tone="ai" /></>);
  const ids = [...container.querySelectorAll("linearGradient")].map((g) => g.id);
  expect(ids.length).toBeGreaterThanOrEqual(2);
  expect(new Set(ids).size).toBe(ids.length);
});

test("PropertyGrid groups collapse", async () => {
  render(<PropertyGrid rows={[{ key: "Heap", value: "2 GB", group: "Runtime" }]} collapsibleGroups />);
  expect(screen.getByText("Heap")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: /Runtime/ }));
  expect(screen.getByRole("button", { name: /Runtime/ }).getAttribute("aria-expanded")).toBe("false");
});

test("PropertyGrid editable value commits through onValueChange", async () => {
  const onValueChange = vi.fn();
  render(<PropertyGrid rows={[{ key: "Name", value: "alpha", editable: true }]} onValueChange={onValueChange} />);
  await userEvent.click(screen.getByRole("button", { name: /alpha/ }));
  await userEvent.clear(screen.getByRole("textbox"));
  await userEvent.type(screen.getByRole("textbox"), "beta{Enter}");
  expect(onValueChange).toHaveBeenCalledWith("Name", "beta");
});

test("Timeline marks the active item", () => {
  render(<Timeline items={[{ id: "a", title: "Build", status: "done" }, { id: "b", title: "Deploy", status: "active" }]} />);
  expect(screen.getByText("Deploy").closest("[data-status]")!.getAttribute("data-status")).toBe("active");
});

test("Stat omits the delta pill when delta is null", () => {
  render(<Stat label="Queue" value="4" delta={null} />);
  expect(screen.queryByText(/%/)).toBeNull();
});

test("Sparkline tolerates empty and single-point data", () => {
  const empty = render(<Sparkline data={[]} />);
  expect(empty.container.querySelector("svg")).toBeTruthy();
  expect(empty.container.querySelector("path")).toBeNull();
  expect(empty.container.querySelector("circle")).toBeNull();
  const one = render(<Sparkline data={[5]} />);
  expect(one.container.querySelector("circle")).toBeTruthy();
});

test("Sparkline label and decorative mode", () => {
  const a = render(<Sparkline aria-label="Latency trend" />);
  expect(a.container.querySelector("svg")!.getAttribute("aria-label")).toBe("Latency trend");
  const b = render(<Sparkline aria-hidden />);
  expect(b.container.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  expect(b.container.querySelector("svg")!.hasAttribute("aria-label")).toBe(false);
});

test("Sparkline accepts warning and info tones", () => {
  const { container } = render(<><Sparkline tone="warning" /><Sparkline tone="info" /></>);
  expect(container.innerHTML).toContain("text-hz-warning");
  expect(container.innerHTML).toContain("text-hz-info");
});

test("PropertyGrid group headers sit in rows", () => {
  render(<PropertyGrid rows={[{ key: "Heap", value: "2 GB", group: "Runtime" }]} collapsibleGroups />);
  expect(screen.getByRole("button", { name: /Runtime/ }).closest("[role=row]")).toBeTruthy();
});

test("interactive Card is a button that activates on Enter and Space", async () => {
  const onClick = vi.fn();
  render(<Card interactive onClick={onClick} title="Open" />);
  const el = screen.getByRole("button");
  el.focus();
  await userEvent.keyboard("{Enter}");
  await userEvent.keyboard(" ");
  expect(onClick).toHaveBeenCalledTimes(2);
});

test("Timeline active item has aria-current and status text", () => {
  render(<Timeline items={[{ id: "a", title: "Build", status: "done" }, { id: "b", title: "Deploy", status: "active" }]} />);
  expect(screen.getByText("Deploy").closest("li")!.getAttribute("aria-current")).toBe("step");
  expect(screen.getByText("Build").closest("li")!.hasAttribute("aria-current")).toBe(false);
  expect(screen.getByText("Completed")).toBeTruthy();
  expect(screen.getByText("In progress")).toBeTruthy();
});

test("interactive Card with actions but no title never nests actions inside a button", () => {
  const { container } = render(<Card interactive title={null} description={null} actions={<button>Open</button>}>Body</Card>);
  expect(container.querySelector('[role="button"] button')).toBeNull();
});
