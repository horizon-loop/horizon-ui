import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { existsSync } from "node:fs";
import { Dialog, Sheet, Popover, HoverCard, Skeleton, Tooltip, HorizonProvider, ResourceChip } from "../../src";

const cls = (e: Element | null | undefined) => (e?.getAttribute("class") ?? "").split(/\s+/);

test("Dialog opens from trigger, is labelled, closes on Escape", async () => {
  const onOpenChange = vi.fn();
  render(<Dialog onOpenChange={onOpenChange} />);
  await userEvent.click(screen.getByRole("button", { name: "Open dialog" }));
  const dialog = await screen.findByRole("dialog", { name: "Rename file" });
  expect(dialog).toBeTruthy();
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ source: "user" }));
});

test("Non-modal Dialog in a container keeps the page usable and ignores clicks outside the container", async () => {
  const host = document.createElement("div");
  const outside = document.createElement("button");
  outside.textContent = "page";
  document.body.append(host, outside);
  const onOpenChange = vi.fn();
  render(<Dialog defaultOpen modal={false} container={host} trigger={null} title="Settings" onOpenChange={onOpenChange} />);
  expect(host.querySelector('[role="dialog"]')).toBeTruthy();
  expect(host.querySelector("[data-hz-scrim]")).toBeTruthy();
  expect(document.body.style.pointerEvents).not.toBe("none");
  await userEvent.click(outside);
  expect(onOpenChange).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog", { name: "Settings" })).toBeTruthy();
  host.remove(); outside.remove();
});

test("Sheet renders side panel when open", () => {
  render(<Sheet open title="Settings" />);
  expect(screen.getByRole("dialog", { name: "Settings" }).getAttribute("data-side")).toBe("right");
});

test("Popover opens", async () => {
  render(<Popover trigger={<button>Open</button>}>Filters here</Popover>);
  await userEvent.click(screen.getByRole("button", { name: "Open" }));
  expect(await screen.findByText("Filters here")).toBeTruthy();
});

test("Popover open on its first render keeps focus where it is; opened by the trigger, focus moves in", async () => {
  const outside = document.body.appendChild(document.createElement("button"));
  outside.focus();
  const { unmount } = render(<Popover defaultOpen trigger={<button>Open</button>}><input aria-label="Field" /></Popover>);
  await screen.findByRole("dialog");
  expect(document.activeElement).toBe(outside);
  unmount();
  outside.remove();

  render(<Popover trigger={<button>Open</button>}><input aria-label="Field" /></Popover>);
  await userEvent.click(screen.getByRole("button", { name: "Open" }));
  const content = await screen.findByRole("dialog");
  await waitFor(() => expect(content.contains(document.activeElement)).toBe(true));
});

test("Dialog: non-modal and open on its first render keeps focus where it is; modal or opened by the user, focus moves in", async () => {
  const outside = document.body.appendChild(document.createElement("button"));
  outside.focus();
  const first = render(<Dialog defaultOpen modal={false} trigger={null} title="Settings"><input aria-label="Field" /></Dialog>);
  await screen.findByRole("dialog");
  expect(document.activeElement).toBe(outside);
  first.unmount();

  outside.focus();
  const modal = render(<Dialog defaultOpen trigger={null} title="Settings"><input aria-label="Field" /></Dialog>);
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Field" })));
  modal.unmount();
  outside.remove();

  render(<Dialog modal={false} trigger={<button>Open</button>} title="Settings"><input aria-label="Field" /></Dialog>);
  await userEvent.click(screen.getByRole("button", { name: "Open" }));
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Field" })));
});

test("Popover avoidCollisions={false} keeps the declared side where the viewport would flip it", async () => {
  // An 800 × 600 viewport with the trigger at its bottom edge: no room below, so a colliding popover flips to the top.
  const html = document.documentElement;
  Object.defineProperty(html, "clientWidth", { configurable: true, value: 800 });
  Object.defineProperty(html, "clientHeight", { configurable: true, value: 600 });
  const sideFor = async (avoidCollisions: boolean) => {
    const { unmount } = render(<Popover avoidCollisions={avoidCollisions} trigger={<button>Open</button>}>Body</Popover>);
    const trigger = screen.getByRole("button", { name: "Open" });
    trigger.getBoundingClientRect = () => new DOMRect(20, 570, 80, 28);
    await userEvent.click(trigger);
    const content = await screen.findByRole("dialog");
    await waitFor(() => expect(content.closest("[data-radix-popper-content-wrapper]")?.getAttribute("style")).toMatch(/translate/));
    const side = content.getAttribute("data-side");
    unmount();
    return side;
  };
  try {
    expect(await sideFor(true)).toBe("top");
    expect(await sideFor(false)).toBe("bottom");
  } finally {
    Reflect.deleteProperty(html, "clientWidth");
    Reflect.deleteProperty(html, "clientHeight");
  }
});

test("Popover collides with its container's edges, not only the viewport's", async () => {
  // A tall 800 × 2000 viewport, but a 600px-tall container with the trigger at its bottom edge.
  const html = document.documentElement;
  Object.defineProperty(html, "clientWidth", { configurable: true, value: 800 });
  Object.defineProperty(html, "clientHeight", { configurable: true, value: 2000 });
  const host = document.body.appendChild(document.createElement("div"));
  host.getBoundingClientRect = () => new DOMRect(0, 0, 800, 600);
  const sideFor = async (container?: HTMLElement) => {
    const { unmount } = render(<Popover container={container} trigger={<button>Open</button>}>Body</Popover>);
    const trigger = screen.getByRole("button", { name: "Open" });
    trigger.getBoundingClientRect = () => new DOMRect(20, 570, 80, 28);
    await userEvent.click(trigger);
    const content = await screen.findByRole("dialog");
    await waitFor(() => expect(content.closest("[data-radix-popper-content-wrapper]")?.getAttribute("style")).toMatch(/translate/));
    const side = content.getAttribute("data-side");
    unmount();
    return side;
  };
  try {
    expect(await sideFor()).toBe("bottom");
    expect(await sideFor(host)).toBe("top");
  } finally {
    host.remove();
    Reflect.deleteProperty(html, "clientWidth");
    Reflect.deleteProperty(html, "clientHeight");
  }
});

test("HoverCard renders its trigger", () => {
  render(<HoverCard />);
  expect(screen.getByText("payments-service")).toBeTruthy();
});

test("Dialog content uses the window overlay surface, size width and the footer bar", () => {
  render(<Dialog open size="lg" />);
  const d = screen.getByRole("dialog", { name: "Rename file" });
  expect(cls(d)).toEqual(expect.arrayContaining(["bg-hz-dialog", "rounded-hz-window", "shadow-hz-4"]));
  expect(d.style.width).toBe("680px");
  const footer = screen.getByRole("button", { name: "Rename" }).closest("div")!;
  expect(cls(footer)).toEqual(expect.arrayContaining(["hz-hairline-t", "bg-hz-panel", "rounded-b-hz-window", "justify-end"]));
});

test("Dialog sizes map to 400/520/680/880 and md is default", () => {
  const { unmount } = render(<Dialog open />);
  expect(screen.getByRole("dialog").style.width).toBe("520px");
  unmount();
  render(<Dialog open size="sm" />);
  expect(screen.getByRole("dialog").style.width).toBe("400px");
});

test("Dialog without a title still has an accessible name and no Radix warnings", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  render(<Dialog open title={null} description={null}>Body</Dialog>);
  expect(screen.getByRole("dialog").getAttribute("aria-labelledby")).toBeTruthy();
  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  warn.mockRestore(); error.mockRestore();
});

test("Dialog dismissible=false has no close button and ignores Escape", async () => {
  const onOpenChange = vi.fn();
  render(<Dialog open dismissible={false} onOpenChange={onOpenChange} />);
  expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange).not.toHaveBeenCalled();
});

test("Dialog close button closes, controlled open is respected, ref lands on content, className merged", async () => {
  const onOpenChange = vi.fn();
  const ref = { current: null as HTMLDivElement | null };
  render(<Dialog open onOpenChange={onOpenChange} ref={ref} className="x-dlg" />);
  expect(ref.current).toBe(screen.getByRole("dialog"));
  expect(cls(ref.current)).toContain("x-dlg");
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("dialog")).toBeTruthy();
});

test("Dialog overlay is a scrim with fade-in", () => {
  render(<Dialog open />);
  const scrim = document.querySelector("[data-hz-scrim]")!;
  expect(cls(scrim)).toEqual(expect.arrayContaining(["bg-hz-scrim", "hz-animate-fade-in"]));
});

test("Sheet sides, width and slide classes", () => {
  const { unmount } = render(<Sheet open title="Settings" width={500} />);
  const right = screen.getByRole("dialog");
  expect(right.style.width).toBe("500px");
  expect(cls(right)).toEqual(expect.arrayContaining(["bg-hz-dialog", "shadow-hz-4", "right-0", "h-full", "hz-slide-right"]));
  unmount();
  const l = render(<Sheet open title="S" side="left" />);
  expect(l.baseElement.querySelector("[role=dialog]")!.getAttribute("data-side")).toBe("left");
  expect(cls(screen.getByRole("dialog"))).toContain("hz-slide-left");
  l.unmount();
  render(<Sheet open title="S" side="bottom" />);
  expect(cls(screen.getByRole("dialog"))).toEqual(expect.arrayContaining(["bottom-0", "hz-slide-bottom", "w-full"]));
});

test("Popover arrow is optional and width applies", () => {
  const { unmount } = render(<HorizonProvider><Popover open arrow width={300} /></HorizonProvider>);
  const c = document.querySelector("[data-radix-popper-content-wrapper] [role=dialog]") as HTMLElement;
  expect(c.style.width).toBe("300px");
  expect(c.querySelector("svg.fill-hz-overlay, [data-hz-arrow]")).toBeTruthy();
  unmount();
  render(<HorizonProvider><Popover open /></HorizonProvider>);
  expect(document.querySelector("[data-hz-arrow]")).toBeNull();
});

test("Popover is controllable and reports changes", async () => {
  const onOpenChange = vi.fn();
  render(<Popover trigger={<button>Open</button>} onOpenChange={onOpenChange}>Body</Popover>);
  await userEvent.click(screen.getByRole("button", { name: "Open" }));
  expect(onOpenChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: "user" }));
});

test("HoverCard opens controlled and shows stats", () => {
  render(<HoverCard open />);
  expect(document.querySelectorAll("[data-hz-stat]").length).toBe(3);
});

test("HoverCard reports onOpenChange via defaultOpen close", async () => {
  const onOpenChange = vi.fn();
  render(<HoverCard defaultOpen onOpenChange={onOpenChange} openDelay={0} />);
  await userEvent.keyboard("{Escape}");
  expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ source: "user" }));
});

test("R61: Tooltip lives under overlays, uses the control radius; Skeleton control radius too", () => {
  expect(existsSync("src/components/overlays/Tooltip.tsx")).toBe(true);
  expect(existsSync("src/components/data/Tooltip.tsx")).toBe(false);
  render(<HorizonProvider><Tooltip open content="Rerun"><button>t</button></Tooltip></HorizonProvider>);
  const bubble = screen.getAllByText("Rerun").find((e) => e.className.includes("bg-hz-tooltip"))!;
  expect(cls(bubble)).toContain("rounded-hz-control");
  expect(cls(bubble)).not.toContain("rounded-hz-field");
  expect(cls(render(<Skeleton radius="control" width={20} />).container.firstElementChild)).toContain("rounded-hz-control");
});

/* Review round 1 */
test("default HoverCard opens after the delay when its trigger is hovered", async () => {
  render(<HoverCard />);
  expect(screen.queryByText(/Handles invoices/)).toBeNull();
  await userEvent.hover(screen.getByText("payments-service"));
  expect(await screen.findByText(/Handles invoices/, undefined, { timeout: 2000 })).toBeTruthy();
});

test("default HoverCard opens when its trigger is focused", async () => {
  render(<HoverCard />);
  await userEvent.tab();
  expect(await screen.findByText(/Handles invoices/)).toBeTruthy();
});

test("ResourceChip forwards extra DOM props on both the button and the span form", () => {
  const { container, rerender } = render(<ResourceChip onClick={() => {}} aria-label="svc" data-x="1" />);
  expect(container.querySelector("button")!.getAttribute("data-x")).toBe("1");
  expect(container.querySelector("button")!.getAttribute("aria-label")).toBe("svc");
  rerender(<ResourceChip data-x="2" />);
  expect(container.querySelector("span")!.getAttribute("data-x")).toBe("2");
});

test("Escape returns focus to the trigger", async () => {
  render(<Dialog />);
  const trigger = screen.getByRole("button", { name: "Open dialog" });
  await userEvent.click(trigger);
  await screen.findByRole("dialog");
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(document.activeElement).toBe(trigger));
});

test("outside click closes a dismissible dialog and is ignored when not dismissible", async () => {
  const a = vi.fn();
  const { unmount } = render(<Dialog open onOpenChange={a} />);
  await userEvent.click(document.querySelector("[data-hz-scrim]")!);
  expect(a).toHaveBeenCalledWith(false, expect.objectContaining({ source: "user" }));
  unmount();
  const b = vi.fn();
  render(<Dialog open dismissible={false} onOpenChange={b} />);
  await userEvent.click(document.querySelector("[data-hz-scrim]")!);
  expect(b).not.toHaveBeenCalled();
});

test("initial focus goes to the first field, else to the panel (not the close button)", async () => {
  const { unmount } = render(<Dialog open />);
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox")));
  unmount();
  render(<Dialog open>Plain body</Dialog>);
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("dialog")));
});

test("motion classes: Dialog has the pop overlay motion, Sheet only the slide", () => {
  const { unmount } = render(<Dialog open />);
  expect(cls(screen.getByRole("dialog"))).toContain("hz-overlay-motion");
  unmount();
  render(<Sheet open />);
  expect(cls(screen.getByRole("dialog"))).not.toContain("hz-overlay-motion");
  expect(cls(screen.getByRole("dialog"))).toContain("hz-slide-right");
  expect(cls(screen.getByRole("dialog"))).toContain("rounded-l-hz-window"); // free edge rounded, like bottom sheets
});
