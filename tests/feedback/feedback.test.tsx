import { render, screen, act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toaster, toast, Banner, InlineAlert, ProgressBar, ProgressRing, Skeleton, EmptyState, Loader, ProgressSteps, ConfirmPopover, ErrorCard, HorizonProvider, Badge } from "../../src";

afterEach(() => { act(() => toast.dismiss()); vi.useRealTimers(); });

test("toast() pushes into a mounted Toaster and dismisses", async () => {
  render(<Toaster />);
  let id = "";
  act(() => { id = toast.success("Pushed 3 commits"); });
  expect(await screen.findByText("Pushed 3 commits")).toBeTruthy();
  act(() => toast.dismiss(id));
});

test("toast action fires", async () => {
  const onClick = vi.fn();
  render(<Toaster />);
  act(() => { toast({ title: "Update available", action: { label: "Restart", onClick } }); });
  await userEvent.click(await screen.findByRole("button", { name: "Restart" }));
  expect(onClick).toHaveBeenCalled();
});

test("toast auto-dismisses after its duration and hover pauses the timer", () => {
  vi.useFakeTimers();
  render(<Toaster />);
  act(() => { toast({ title: "Quick one", duration: 1000 }); });
  expect(screen.getByText("Quick one")).toBeTruthy();
  act(() => { vi.advanceTimersByTime(600); });
  fireEvent.mouseEnter(screen.getByText("Quick one").closest("[data-toast]")!);
  act(() => { vi.advanceTimersByTime(5000); });
  expect(screen.getByText("Quick one")).toBeTruthy();
  fireEvent.mouseLeave(screen.getByText("Quick one").closest("[data-toast]")!);
  act(() => { vi.advanceTimersByTime(500); });
  act(() => { vi.advanceTimersByTime(300); });
  expect(screen.queryByText("Quick one")).toBeNull();
});

test("unmounting the Toaster clears timers", () => {
  vi.useFakeTimers();
  const { unmount } = render(<Toaster />);
  act(() => { toast({ title: "Temp", duration: 1000 }); });
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});

test("dismiss clears the pending timer", () => {
  vi.useFakeTimers();
  render(<Toaster />);
  let id = "";
  act(() => { id = toast({ title: "Temp", duration: 1000 }); });
  act(() => toast.dismiss(id));
  act(() => { vi.advanceTimersByTime(500); });
  expect(vi.getTimerCount()).toBe(0);
});

test("toast region is a polite status region; max limits visible toasts", () => {
  render(<Toaster max={2} />);
  const region = screen.getByRole("status");
  expect(region.getAttribute("aria-live")).toBe("polite");
  act(() => { toast({ title: "one" }); toast({ title: "two" }); toast({ title: "three" }); });
  expect(screen.queryByText("one")).toBeNull();
  expect(screen.getByText("two")).toBeTruthy();
  expect(screen.getByText("three")).toBeTruthy();
});

test("error toasts are announced assertively", () => {
  render(<Toaster />);
  act(() => { toast.error("Push rejected"); });
  expect(screen.getByRole("alert").textContent).toContain("Push rejected");
});

test("toast.promise resolves with the original value and swaps the message", async () => {
  render(<Toaster />);
  let resolve!: (v: number) => void;
  const p = new Promise<number>((r) => { resolve = r; });
  let out!: Promise<number>;
  act(() => { out = toast.promise(p, { loading: "Pushing…", success: "Pushed", error: "Push failed" }); });
  expect(screen.getByText("Pushing…")).toBeTruthy();
  await act(async () => { resolve(7); });
  expect(await out).toBe(7);
  expect(screen.getByText("Pushed")).toBeTruthy();
});

test("toast.promise rejects with the original error", async () => {
  render(<Toaster />);
  const err = new Error("nope");
  let out!: Promise<unknown>;
  act(() => { out = toast.promise(Promise.reject(err), { loading: "Pushing…", success: "Pushed", error: "Push failed" }); });
  await expect(out).rejects.toBe(err);
  expect(await screen.findByText("Push failed")).toBeTruthy();
});

test("Toaster demo renders three static samples", () => {
  render(<Toaster demo />);
  expect(document.querySelectorAll("[data-toast-title]")).toHaveLength(3);
});

test("Banner dismiss", async () => {
  const onDismiss = vi.fn();
  render(<Banner onDismiss={onDismiss} />);
  await userEvent.click(screen.getByRole("button", { name: /dismiss/i }));
  expect(onDismiss).toHaveBeenCalled();
});

test("Banner defaults and className/ref", () => {
  const ref = { current: null as HTMLDivElement | null };
  render(<Banner className="extra" ref={ref} />);
  expect(screen.getByText("Sync paused")).toBeTruthy();
  expect(ref.current?.className).toContain("extra");
});

test("InlineAlert danger uses role alert", () => {
  render(<InlineAlert tone="danger" title="Failed" />);
  expect(screen.getByRole("alert")).toBeTruthy();
});

test("InlineAlert non-danger uses role status", () => {
  render(<InlineAlert />);
  expect(screen.getByRole("status")).toBeTruthy();
});

test("ProgressBar aria values and indeterminate", () => {
  const { rerender } = render(<ProgressBar value={40} />);
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("40");
  rerender(<ProgressBar indeterminate />);
  expect(screen.getByRole("progressbar").hasAttribute("aria-valuenow")).toBe(false);
});

test("ProgressBar default label", () => {
  render(<ProgressBar />);
  expect(screen.getByText("Analyzing…")).toBeTruthy();
  expect(screen.getByText("62%")).toBeTruthy();
});

test("ProgressRing shows percentage", () => {
  render(<ProgressRing value={72} />);
  expect(screen.getByText("72%")).toBeTruthy();
});

test("Skeleton lines", () => {
  const { container } = render(<Skeleton lines={4} />);
  expect(container.querySelectorAll(".hz-animate-skeleton")).toHaveLength(4);
});

test("EmptyState, Loader, ProgressSteps, ErrorCard defaults", () => {
  render(<><EmptyState /><Loader /><ProgressSteps /><ErrorCard /></>);
  expect(screen.getByText("No problems found")).toBeTruthy();
  expect(screen.getByText("Loading workspace")).toBeTruthy();
  expect(screen.getByText("Run tests")).toBeTruthy();
  expect(screen.getByText("Build failed")).toBeTruthy();
});

test("ErrorCard retry fires and stack toggles", async () => {
  const onRetry = vi.fn();
  render(<ErrorCard onRetry={onRetry} />);
  await userEvent.click(screen.getByRole("button", { name: /retry/i }));
  expect(onRetry).toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: /stack/i }));
  expect(screen.getByText(/at com\.example/)).toBeTruthy();
});

test("ConfirmPopover confirms", async () => {
  const onConfirm = vi.fn();
  render(<HorizonProvider><ConfirmPopover onConfirm={onConfirm} /></HorizonProvider>);
  await userEvent.click(screen.getByRole("button", { name: "Delete branch" }));
  await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
  expect(onConfirm).toHaveBeenCalled();
});

describe("review round 1", () => {
  test("a dismissed toast does not reappear in the next Toaster after unmount", () => {
    const first = render(<Toaster />);
    let id = "";
    act(() => { id = toast({ title: "Leaky", duration: Infinity }); });
    act(() => toast.dismiss(id));
    first.unmount();
    render(<Toaster />);
    expect(screen.queryByText("Leaky")).toBeNull();
  });

  test("toast.promise dismissed while loading does not come back on settle", async () => {
    render(<Toaster />);
    let resolve!: () => void;
    const p = new Promise<void>((r) => { resolve = r; });
    let id = "";
    act(() => { void toast.promise(p, { loading: "Pushing…", success: "Pushed", error: "Failed" }); });
    id = [...document.querySelectorAll("[data-toast]")].length ? "x" : "";
    act(() => toast.dismiss());
    await act(async () => { resolve(); });
    await act(async () => { await new Promise((r) => setTimeout(r, 250)); });
    expect(screen.queryByText("Pushed")).toBeNull();
    expect(id).toBe("x");
  });

  test("hover and focus pause separately; resumes only when neither is active", () => {
    vi.useFakeTimers();
    render(<Toaster />);
    act(() => { toast({ title: "Held", duration: 1000 }); });
    const el = screen.getByText("Held").closest("[data-toast]")!;
    fireEvent.mouseEnter(el);
    fireEvent.focus(el);
    fireEvent.mouseLeave(el);
    act(() => { vi.advanceTimersByTime(5000); });
    act(() => { vi.advanceTimersByTime(300); });
    expect(screen.getByText("Held")).toBeTruthy();
    fireEvent.blur(el);
    act(() => { vi.advanceTimersByTime(1100); });
    act(() => { vi.advanceTimersByTime(300); });
    expect(screen.queryByText("Held")).toBeNull();
  });

  describe("ErrorCard copy", () => {
    const orig = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    afterEach(() => { if (orig) Object.defineProperty(navigator, "clipboard", orig); else delete (navigator as { clipboard?: unknown }).clipboard; });
    test("shows Copied only after the write resolves", async () => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } });
      render(<ErrorCard />);
      await userEvent.click(screen.getByRole("button", { name: "Copy" }));
      expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
    });
    test("a rejected write keeps the label and does not throw", async () => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
      render(<ErrorCard />);
      await userEvent.click(screen.getByRole("button", { name: "Copy" }));
      await act(async () => {});
      expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
    });
    test("a missing clipboard is tolerated", async () => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
      render(<ErrorCard />);
      await userEvent.click(screen.getByRole("button", { name: "Copy" }));
      expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
    });
  });

  test("ProgressRing has an accessible name", () => {
    render(<ProgressRing />);
    expect(screen.getByRole("progressbar").getAttribute("aria-label")).toBe("Progress");
  });

  test("progress tracks use the translucent hover-2 fill (R56)", () => {
    const { container } = render(<><ProgressBar /><ProgressRing /></>);
    expect(container.querySelector('[role="progressbar"].bg-hz-hover-2')).toBeTruthy();
    expect(container.querySelector("circle.stroke-hz-hover-2")).toBeTruthy();
    expect(container.innerHTML).not.toContain("hz-inset");
  });

  test("ai tone uses the ai-2 tint with plain foreground text (R53)", () => {
    const html = render(<><Banner tone="ai" /><InlineAlert tone="ai" /><Badge tone="ai">Apollo</Badge></>).container.innerHTML;
    expect(html.match(/bg-hz-ai-2\/10/g)).toHaveLength(3);
    expect(html).not.toContain("bg-hz-accent-tint");
  });

  test("arc Loader is a fixed 75/25 dash on the shared spinner (R54)", () => {
    const { container } = render(<Loader variant="arc" />);
    expect(container.querySelector('[stroke-dasharray="75 25"]')).toBeTruthy();
    expect(container.innerHTML).not.toContain("hz-animate-arc");
  });
});
