import type React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Key, SplitButton, SegmentedControl, ToggleButton, Toolbar, ToolbarSeparator, ToolbarSearch, Link, ButtonGroup, HorizonProvider } from "../../src";

const wrap = (n: React.ReactNode) => <HorizonProvider>{n}</HorizonProvider>;

test("Key toggles pressed and shows a live dot", async () => {
  const onPressedChange = vi.fn();
  const { container } = render(wrap(<Key label="Note" live defaultPressed={false} onPressedChange={onPressedChange} />));
  const k = screen.getByRole("button", { name: "Note" });
  await userEvent.click(k);
  expect(onPressedChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: "user" }));
  expect(k.hasAttribute("data-pressed")).toBe(true);
  expect(container.querySelector(".hz-live-dot")).not.toBeNull();
});

test("Key defaults: square keycap md, never adds key-down classes", () => {
  render(wrap(<Key />));
  const k = screen.getByRole("button", { name: "Select" });
  expect(k.className).toContain("hz-key");
  expect(k.className).toContain("rounded-hz-key");
  expect(k.className).toContain("h-hz-key");
  expect(k.className).not.toContain("bg-hz-key-down");
});

test("Key shapes, sizes, ai live dot and static state", () => {
  const { container } = render(wrap(<Key shape="round" size="sm" live="ai" state="hover" tone="danger" />));
  const k = screen.getByRole("button");
  expect(k.className).toContain("rounded-full");
  expect(k.className).toContain("h-hz-key-sm");
  expect(k.hasAttribute("data-hz-hover")).toBe(true);
  expect(container.querySelector(".hz-live-dot-ai")).not.toBeNull();
});

test("Key without toggle props is a plain button", () => {
  render(wrap(<Key state="pressed" />));
  expect(screen.getByRole("button").hasAttribute("data-pressed")).toBe(true);
});

test("ToolbarSearch opens on click", async () => {
  const onOpen = vi.fn();
  render(<ToolbarSearch onOpen={onOpen} />);
  await userEvent.click(screen.getByRole("button", { name: /search/i }));
  expect(onOpen).toHaveBeenCalled();
});

test("SplitButton main click and menu open", async () => {
  const onClick = vi.fn();
  render(<SplitButton onClick={onClick} />);
  await userEvent.click(screen.getByRole("button", { name: "Run tests" }));
  expect(onClick).toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: /more options/i }));
  expect(await screen.findByRole("menuitem", { name: /Debug/ })).toBeTruthy();
});

test("SplitButton menu item calls onSelect; secondary variant renders", async () => {
  const onSelect = vi.fn();
  render(wrap(<SplitButton variant="secondary" menu={[{ label: "Go", shortcut: "⌘G", onSelect }]} />));
  await userEvent.click(screen.getByRole("button", { name: /more options/i }));
  await userEvent.click(await screen.findByRole("menuitem", { name: /Go/ }));
  expect(onSelect).toHaveBeenCalled();
});

test("SegmentedControl uncontrolled selection", async () => {
  const onValueChange = vi.fn();
  render(<SegmentedControl options={[{ value: "code", label: "Code" }, { value: "split", label: "Split" }, { value: "preview", label: "Preview" }]} defaultValue="split" onValueChange={onValueChange} aria-label="View" />);
  expect(screen.getByRole("radio", { name: "Split" }).getAttribute("data-state")).toBe("on");
  await userEvent.click(screen.getByRole("radio", { name: "Preview" }));
  expect(onValueChange).toHaveBeenCalledWith("preview", expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("radio", { name: "Preview" }).getAttribute("data-state")).toBe("on");
});

test("SegmentedControl cannot be deselected", async () => {
  render(<SegmentedControl options={[{ value: "code", label: "Code" }, { value: "split", label: "Split" }, { value: "preview", label: "Preview" }]} defaultValue="split" aria-label="View" />);
  await userEvent.click(screen.getByRole("radio", { name: "Split" }));
  expect(screen.getByRole("radio", { name: "Split" }).getAttribute("data-state")).toBe("on");
});

test("ToggleButton toggles aria-pressed", async () => {
  render(<ToggleButton>Wrap</ToggleButton>);
  const b = screen.getByRole("button", { name: "Wrap" });
  await userEvent.click(b);
  expect(b.getAttribute("aria-pressed")).toBe("true");
  expect(b.className).toContain("bg-hz-key-down");
});

test("Toolbar renders a toolbar with separators", () => {
  render(wrap(<Toolbar aria-label="Run"><ToolbarSeparator /></Toolbar>));
  expect(screen.getByRole("toolbar", { name: "Run" })).toBeTruthy();
  expect(screen.getAllByRole("separator").length).toBeGreaterThan(0);
});

test("default Toolbar has keys and a search well", () => {
  render(wrap(<Toolbar />));
  expect(screen.getByRole("button", { name: "Note" }).hasAttribute("data-pressed")).toBe(true);
  expect(screen.getByRole("button", { name: /search/i })).toBeTruthy();
});

test("Toolbar is a pill of round ghost keys; a Key outside stays a raised square keycap (1.1)", () => {
  render(wrap(<><Toolbar aria-label="Tools"><Key label="In" defaultPressed /><ToolbarSeparator /><ToolbarSearch /></Toolbar><Key label="Out" /></>));
  const bar = screen.getByRole("toolbar", { name: "Tools" });
  expect(bar.className).toContain("rounded-full");
  expect(bar.className).toContain("gap-1");
  const inside = screen.getByRole("button", { name: "In" });
  expect(inside.className).toContain("hz-key-ghost");
  expect(inside.className).toContain("rounded-full");
  expect(inside.getAttribute("aria-pressed")).toBe("true");
  const outside = screen.getByRole("button", { name: "Out" });
  expect(outside.className.split(" ")).toContain("hz-key");
  expect(outside.className).toContain("rounded-hz-key");
  expect(screen.getByRole("separator").className).toEqual(expect.stringContaining("mx-1"));
  expect(screen.getByRole("separator").className).toEqual(expect.stringContaining("w-px"));
  expect(screen.getByRole("button", { name: /search/i }).className).toContain("rounded-full");
});

test("Key look prop overrides the toolbar default", () => {
  render(wrap(<Toolbar><Key label="Cap" look="raised" shape="square" /></Toolbar>));
  const k = screen.getByRole("button", { name: "Cap" });
  expect(k.className.split(" ")).toContain("hz-key");
  expect(k.className).toContain("rounded-hz-key");
});

test("external Link opens in new tab safely", () => {
  render(<Link href="https://example.com" external>Docs</Link>);
  const a = screen.getByRole("link", { name: /Docs/ });
  expect(a.getAttribute("target")).toBe("_blank");
  expect(a.getAttribute("rel")).toContain("noopener");
});

test("muted Link uses muted colour", () => {
  render(<Link href="#" muted>Docs</Link>);
  expect(screen.getByRole("link").className).toContain("text-hz-fg-muted");
});

test("ButtonGroup attached renders a group", () => {
  render(<ButtonGroup attached />);
  expect(screen.getByRole("group")).toBeTruthy();
});

test("ButtonGroup attached centres labels: the overlap pixel moves from end to start padding", () => {
  render(<ButtonGroup attached />);
  const cls = screen.getByRole("group").className;
  expect(cls).toContain("[&>.h-hz-control-md:not(:last-child):not(.px-0)]:ps-[13px]");
  expect(cls).toContain("[&>.h-hz-control-md:not(:last-child):not(.px-0)]:pe-[15px]");
});

test("SplitButton chevron is square at every size", () => {
  for (const size of ["sm", "md", "lg"] as const) {
    const { unmount } = render(<HorizonProvider><SplitButton size={size}>Run</SplitButton></HorizonProvider>);
    const c = screen.getByRole("button", { name: "More options" }).className;
    expect(c).toContain(`w-hz-control-${size}`);
    expect(c).toContain("px-0");
    expect(c).not.toContain("w-6");
    unmount();
  }
});
