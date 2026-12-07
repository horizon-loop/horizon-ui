import { render, screen, fireEvent, within, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { CodeBlock, DiffReview, ContextTray, ContextMeter, InlineSuggestion, SelectionToolbar, TokenUsage, Markdown, ToolRun, HorizonProvider } from "../../src";
import type { DiffFile } from "../../src";
import { formatTokens } from "../../src/components/ai/format";

function stubClipboard(writeText: (t: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
}
afterEach(() => {
  vi.useRealTimers();
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
});

test("CodeBlock copy calls back with code", async () => {
  const onCopy = vi.fn();
  render(<CodeBlock code="val x = 1" language="kotlin" filename="X.kt" onCopy={onCopy} />);
  await userEvent.click(screen.getByRole("button", { name: /copy/i }));
  expect(onCopy).toHaveBeenCalledWith("val x = 1");
});

test("DiffReview accept all and hunk decision", async () => {
  const onAcceptAll = vi.fn(); const onHunkDecision = vi.fn();
  render(<DiffReview onAcceptAll={onAcceptAll} onHunkDecision={onHunkDecision} />);
  await userEvent.click(screen.getByRole("button", { name: "Accept all" }));
  expect(onAcceptAll).toHaveBeenCalled();
  await userEvent.click(screen.getAllByRole("button", { name: "Accept hunk" })[0]);
  expect(onHunkDecision).toHaveBeenCalledWith(0, expect.any(String), "accepted");
});

test("DiffReview split view", async () => {
  render(<DiffReview defaultView="split" />);
  expect(screen.getByRole("radio", { name: "Split" }).getAttribute("data-state")).toBe("on");
});

test("ContextTray remove", async () => {
  const onRemove = vi.fn();
  render(<ContextTray items={[{ id: "c", kind: "file", label: "RateTable.kt", tokens: 1200 }]} onRemove={onRemove} />);
  await userEvent.click(screen.getByRole("button", { name: "Remove RateTable.kt" }));
  expect(onRemove).toHaveBeenCalledWith("c");
});

test("ContextMeter warns near the limit", () => {
  const { container } = render(<ContextMeter used={170_000} limit={200_000} />);
  expect(container.innerHTML).toContain("text-hz-warning-fg");
});

test("InlineSuggestion Tab accepts", () => {
  const onAccept = vi.fn();
  render(<InlineSuggestion onAccept={onAccept} />);
  fireEvent.keyDown(screen.getByRole("group", { name: /suggestion/i }), { key: "Tab" });
  expect(onAccept).toHaveBeenCalled();
});

test("SelectionToolbar fires with the selected text", async () => {
  const onAction = vi.fn();
  render(<SelectionToolbar onAction={onAction} />);
  await userEvent.click(screen.getByRole("button", { name: /Explain/ }));
  expect(onAction).toHaveBeenCalledWith("explain", "rates.lookup(currency)");
});

test("TokenUsage shows cost", () => {
  render(<TokenUsage />);
  expect(screen.getByText(/18\.42/)).toBeTruthy();
});

/* ---- CodeBlock ---- */

test("CodeBlock default is the 14-line RateTable.kt snippet with header, language and no actions", () => {
  const { container } = render(<CodeBlock />);
  expect(screen.getByText("RateTable.kt")).toBeTruthy();
  expect(screen.getByText("kotlin")).toBeTruthy();
  expect(container.querySelector("pre")!.textContent!.split("\n")).toHaveLength(14);
  expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Insert" })).toBeNull();
});

test("CodeBlock Apply and Insert fire; applied swaps Apply for an Applied badge", async () => {
  const onApply = vi.fn(); const onInsert = vi.fn();
  const { rerender } = render(<CodeBlock onApply={onApply} onInsert={onInsert} />);
  await userEvent.click(screen.getByRole("button", { name: "Apply" }));
  await userEvent.click(screen.getByRole("button", { name: "Insert" }));
  expect(onApply).toHaveBeenCalledTimes(1);
  expect(onInsert).toHaveBeenCalledTimes(1);
  rerender(<CodeBlock onApply={onApply} onInsert={onInsert} applied />);
  expect(screen.getByText("Applied")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Apply" })).toBeNull();
});

test("CodeBlock announces Copied once through a status region, then clears after 1.5s", async () => {
  vi.useFakeTimers();
  stubClipboard(() => Promise.resolve());
  render(<CodeBlock code="val x = 1" language="kotlin" />);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("");
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: /copy/i })); });
  expect(status.textContent).toBe("Copied");
  expect(screen.getAllByRole("status")).toHaveLength(1);
  act(() => { vi.advanceTimersByTime(1600); });
  expect(status.textContent).toBe("");
});

test("CodeBlock copy without a clipboard still calls back and does not throw", async () => {
  const onCopy = vi.fn();
  render(<CodeBlock code="val x = 1" onCopy={onCopy} />);
  await userEvent.click(screen.getByRole("button", { name: /copy/i }));
  expect(onCopy).toHaveBeenCalledWith("val x = 1");
  expect(screen.getByRole("status").textContent).toBe("");
});

test("CodeBlock copy that rejects does not announce", async () => {
  stubClipboard(() => Promise.reject(new Error("denied")));
  render(<CodeBlock code="val x = 1" />);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: /copy/i })); });
  expect(screen.getByRole("status").textContent).toBe("");
});

test("CodeBlock diff variant tints added and removed lines; line numbers and maxHeight apply", () => {
  const { container } = render(<CodeBlock variant="diff" language="diff" code={"@@ x\n-old\n+new\n same"} showLineNumbers maxHeight={120} />);
  expect(container.querySelector('[data-diff="add"]')).not.toBeNull();
  expect(container.querySelector('[data-diff="remove"]')).not.toBeNull();
  expect(container.querySelector("pre")!.getAttribute("style")).toContain("max-height: 120px");
  expect(container.querySelectorAll("[data-line-number]")).toHaveLength(4);
});

test("ToolRun result region is named Result and a fence without a language says text", () => {
  render(<ToolRun defaultOpen call={{ id: "1", tool: "bash", status: "success", result: "ok" }} />);
  expect(screen.getByRole("region", { name: "Result" })).toBeTruthy();
  const md = render(<Markdown source={"```\nplain\n```"} />);
  expect(md.container.textContent).toContain("text");
  expect(md.container.textContent).not.toMatch(/plain(?!plain)\s*Copy/i);
});

test("Markdown fences and ToolRun results render through CodeBlock", () => {
  const { container } = render(<Markdown source={"```kotlin\nval x = 1\n```"} />);
  expect(container.querySelector('[data-hz-code-block]')).not.toBeNull();
  const tool = render(<ToolRun defaultOpen call={{ id: "1", tool: "read_file", status: "success", result: "class RateTable", resultKind: "code" }} />);
  expect(tool.container.querySelector('[data-hz-code-block]')).not.toBeNull();
});

/* ---- DiffReview ---- */

test("DiffReview toolbar counts files and lines from the default diff", () => {
  const { container } = render(<DiffReview />);
  expect(container.textContent).toContain("2 files changed");
  expect(container.textContent).toContain("+18");
  expect(container.textContent).toContain("−7");
  expect(screen.getAllByRole("button", { name: "Accept hunk" })).toHaveLength(3);
  expect(screen.getAllByRole("button", { name: "Reject hunk" })).toHaveLength(3);
});

test("DiffReview an accepted hunk collapses to a success receipt, a rejected one to a muted struck row", async () => {
  const onHunkDecision = vi.fn();
  const { container } = render(<DiffReview onHunkDecision={onHunkDecision} />);
  await userEvent.click(screen.getAllByRole("button", { name: "Accept hunk" })[0]);
  expect(container.querySelector('[data-hunk-status="accepted"]')).not.toBeNull();
  expect(screen.getAllByRole("button", { name: "Accept hunk" })).toHaveLength(2);
  await userEvent.click(screen.getAllByRole("button", { name: "Reject hunk" })[0]);
  expect(onHunkDecision).toHaveBeenLastCalledWith(0, expect.any(String), "rejected");
  const rejected = container.querySelector('[data-hunk-status="rejected"]')!;
  expect(rejected.className).toContain("line-through");
  expect(screen.getByRole("status").textContent).toMatch(/rejected/i);
});

test("DiffReview moves focus to the receipt after a decision", async () => {
  render(<DiffReview />);
  await userEvent.click(screen.getAllByRole("button", { name: "Accept hunk" })[0]);
  expect(document.activeElement?.getAttribute("data-hunk-status")).toBe("accepted");
});

test("DiffReview hunk status can be controlled through files", () => {
  const files: DiffFile[] = [{
    path: "billing/RateTable.kt", added: 1, removed: 0,
    hunks: [
      { id: "a", header: "@@ -1,1 +1,2 @@", status: "accepted", lines: [{ tokens: [{ text: "val a = 1" }], diff: "add" }] },
      { id: "b", header: "@@ -9,1 +10,2 @@", status: "rejected", lines: [{ tokens: [{ text: "val b = 2" }], diff: "add" }] },
      { id: "c", header: "@@ -20,1 +22,2 @@", lines: [{ tokens: [{ text: "val c = 3" }], diff: "add" }] },
    ],
  }];
  const { container } = render(<DiffReview files={files} />);
  expect(container.querySelector('[data-hunk-status="accepted"]')).not.toBeNull();
  expect(container.querySelector('[data-hunk-status="rejected"]')).not.toBeNull();
  expect(screen.getAllByRole("button", { name: "Accept hunk" })).toHaveLength(1);
  expect(container.textContent).toContain("1 file changed");
});

test("DiffReview view is controllable and split pairs removed and added lines in aligned rows", async () => {
  const onViewChange = vi.fn();
  const { container } = render(<DiffReview view="unified" onViewChange={onViewChange} />);
  expect(container.querySelector("[data-split-row]")).toBeNull();
  await userEvent.click(screen.getByRole("radio", { name: "Split" }));
  expect(onViewChange).toHaveBeenCalledWith("split", expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("radio", { name: "Unified" }).getAttribute("data-state")).toBe("on");
});

test("DiffReview split renders before and after cells per row", () => {
  const { container } = render(<DiffReview defaultView="split" />);
  const rows = container.querySelectorAll("[data-split-row]");
  expect(rows.length).toBeGreaterThan(5);
  expect(container.querySelector('[data-split-cell="before"][data-diff="remove"]')).not.toBeNull();
  expect(container.querySelector('[data-split-cell="after"][data-diff="add"]')).not.toBeNull();
});

test("DiffReview split pairs removed with added lines and fills the shorter side", () => {
  const files: DiffFile[] = [{ path: "a.kt", added: 3, removed: 2, hunks: [{ id: "h", header: "@@ -1,3 +1,4 @@", lines: [
    { tokens: [{ text: "ctx" }] },
    { tokens: [{ text: "old1" }], diff: "remove" }, { tokens: [{ text: "old2" }], diff: "remove" },
    { tokens: [{ text: "new1" }], diff: "add" }, { tokens: [{ text: "new2" }], diff: "add" }, { tokens: [{ text: "new3" }], diff: "add" },
  ] }] }];
  const { container } = render(<DiffReview files={files} defaultView="split" />);
  const rows = [...container.querySelectorAll("[data-split-row]")];
  expect(rows).toHaveLength(4);
  const cell = (r: number, side: string) => rows[r].querySelector(`[data-split-cell="${side}"]`)!;
  expect(cell(0, "before").textContent).toContain("ctx");
  expect(cell(0, "after").textContent).toContain("ctx");
  expect(cell(1, "before").textContent).toContain("old1");
  expect(cell(1, "after").textContent).toContain("new1");
  expect(cell(2, "before").textContent).toContain("old2");
  expect(cell(2, "after").textContent).toContain("new2");
  expect(cell(3, "before").textContent).toBe("");
  expect(cell(3, "before").getAttribute("data-diff")).toBeNull();
  expect(cell(3, "after").textContent).toContain("new3");
});

test("DiffReview unified strikes removed lines and its scroller is a labelled focus stop", () => {
  const { container } = render(<DiffReview />);
  expect(container.querySelector('[data-diff="remove"]')!.innerHTML).toContain("line-through");
  const scroller = container.querySelector('[role="region"][aria-label^="Changes in"]')!;
  expect(scroller.getAttribute("tabindex")).toBe("0");
});

test("DiffReview bulk buttons decide every pending hunk locally when the host gives no handler", async () => {
  const onHunkDecision = vi.fn();
  const { container } = render(<DiffReview onHunkDecision={onHunkDecision} />);
  await userEvent.click(screen.getAllByRole("button", { name: "Reject hunk" })[0]);
  onHunkDecision.mockClear();
  await userEvent.click(screen.getByRole("button", { name: "Accept all" }));
  expect(onHunkDecision).toHaveBeenCalledTimes(2);
  expect(onHunkDecision).toHaveBeenCalledWith(0, "h2", "accepted");
  expect(onHunkDecision).toHaveBeenCalledWith(1, "h3", "accepted");
  expect(container.querySelectorAll('[data-hunk-status="accepted"]')).toHaveLength(2);
  expect(container.querySelectorAll('[data-hunk-status="rejected"]')).toHaveLength(1);
  expect(screen.getByRole("button", { name: "Accept all" }).hasAttribute("disabled")).toBe(true);
  expect(screen.getByRole("button", { name: "Reject all" }).hasAttribute("disabled")).toBe(true);
});

test("DiffReview moves focus to the first decided receipt after a bulk decision", async () => {
  render(<DiffReview />);
  await userEvent.click(screen.getByRole("button", { name: "Accept all" }));
  expect(document.activeElement?.getAttribute("data-hunk-status")).toBe("accepted");
  expect(document.activeElement?.textContent).toContain("@@ -10,6 +10,5 @@");
});

test("DiffReview unified regions in one file have distinct names", () => {
  const { container } = render(<DiffReview />);
  const names = [...container.querySelectorAll('[role="region"][aria-label^="Changes in"]')].map((e) => e.getAttribute("aria-label"));
  expect(new Set(names).size).toBe(names.length);
  expect(names[0]).toContain("@@ -10,6 +10,5 @@");
});

test("DiffReview Reject all without a handler rejects every hunk", async () => {
  const { container } = render(<DiffReview />);
  await userEvent.click(screen.getByRole("button", { name: "Reject all" }));
  expect(container.querySelectorAll('[data-hunk-status="rejected"]')).toHaveLength(3);
});

test("DiffReview bulk buttons are disabled when nothing is pending, even with a handler", () => {
  const files: DiffFile[] = [{ path: "a.kt", added: 1, removed: 0, hunks: [{ id: "h", header: "@@ -1 +1 @@", status: "accepted", lines: [{ tokens: [{ text: "x" }], diff: "add" }] }] }];
  render(<DiffReview files={files} onAcceptAll={() => {}} />);
  expect(screen.getByRole("button", { name: "Accept all" }).hasAttribute("disabled")).toBe(true);
});

test("DiffReview file cards collapse", async () => {
  render(<DiffReview />);
  const trigger = screen.getByRole("button", { name: /InvoiceService\.kt/ });
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  await userEvent.click(trigger);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
});

test("DiffReview reject all fires", async () => {
  const onRejectAll = vi.fn();
  render(<DiffReview onRejectAll={onRejectAll} />);
  await userEvent.click(screen.getByRole("button", { name: "Reject all" }));
  expect(onRejectAll).toHaveBeenCalled();
});

/* ---- ContextTray ---- */

test("ContextTray default shows five cards with token counts", () => {
  render(<ContextTray />);
  expect(screen.getAllByRole("listitem")).toHaveLength(5);
  expect(screen.getByText("1.2k")).toBeTruthy();
});

test("ContextTray pin toggles by pinned state and reveals on focus", async () => {
  const onPinChange = vi.fn();
  render(<ContextTray onPinChange={onPinChange} items={[
    { id: "a", kind: "file", label: "RateTable.kt" },
    { id: "b", kind: "symbol", label: "RateTable.lookup", pinned: true },
  ]} />);
  await userEvent.click(screen.getByRole("button", { name: "Pin RateTable.kt" }));
  expect(onPinChange).toHaveBeenCalledWith("a", true);
  expect(screen.getByRole("button", { name: "Pin RateTable.kt" }).getAttribute("aria-pressed")).toBe("false");
  const pinned = screen.getByRole("button", { name: "Pin RateTable.lookup" });
  expect(pinned.getAttribute("aria-pressed")).toBe("true");
  expect(pinned.querySelector("svg")!.getAttribute("class")).toContain("fill-current");
  expect(pinned.closest("li")!.querySelector(".truncate")!.parentElement!.className.split(" ")).toContain("pr-11");
  await userEvent.click(pinned);
  expect(onPinChange).toHaveBeenCalledWith("b", false);
  expect(screen.getByRole("button", { name: "Remove RateTable.kt" }).className).toContain("group-focus-within/ctx:opacity-100");
});

test("ContextTray renders each kind and the grid layout", () => {
  const kinds = ["file", "selection", "symbol", "url", "doc", "terminal", "image"] as const;
  const { container } = render(<ContextTray layout="grid" items={kinds.map((kind) => ({ id: kind, kind, label: `${kind} item`, detail: "detail" }))} />);
  expect(screen.getAllByRole("listitem")).toHaveLength(7);
  expect(container.querySelector("ul")!.className).toContain("grid");
});

/* ---- ContextMeter ---- */

test("ContextMeter default label, breakdown and meter semantics", () => {
  render(<ContextMeter />);
  expect(screen.getByText("84.2k / 200k tokens")).toBeTruthy();
  const meter = screen.getByRole("meter");
  expect(meter.getAttribute("aria-valuenow")).toBe("84200");
  expect(meter.getAttribute("aria-valuemax")).toBe("200000");
  expect(screen.getByText("System")).toBeTruthy();
  expect(screen.getByText("Files")).toBeTruthy();
});

test("ContextMeter segments use literal category fills", () => {
  const { container } = render(<ContextMeter />);
  for (const c of ["bg-hz-cat-1", "bg-hz-cat-2", "bg-hz-cat-3", "bg-hz-cat-4"]) expect(container.innerHTML).toContain(c);
});

test("ContextMeter turns danger at 95% and names the state for assistive tech", () => {
  const { container } = render(<ContextMeter used={192_000} limit={200_000} />);
  expect(container.innerHTML).toContain("text-hz-danger-fg");
  expect(container.innerHTML).not.toContain("text-hz-warning-fg");
  expect(container.textContent).toMatch(/almost out of context/i);
  expect(render(<ContextMeter used={170_000} />).container.textContent).not.toMatch(/almost out of context/i);
});

test("ContextMeter uses the demo breakdown only when neither used nor breakdown is given", () => {
  const { unmount } = render(<ContextMeter />);
  expect(screen.getByText("System")).toBeTruthy();
  unmount();
  render(<ContextMeter used={84_200} />);
  expect(screen.queryByText("System")).toBeNull();
  expect(screen.getByText("Used")).toBeTruthy();
});

test("formatTokens rolls over to the next unit", () => {
  expect(formatTokens(999_950)).toBe("1M");
  expect(formatTokens(999_949)).toBe("999.9k");
  expect(formatTokens(84_200)).toBe("84.2k");
  expect(formatTokens(1_240_000)).toBe("1.24M");
});

test("ContextMeter below 80% is neutral", () => {
  const { container } = render(<ContextMeter />);
  expect(container.innerHTML).not.toContain("text-hz-warning-fg");
  expect(container.innerHTML).not.toContain("text-hz-danger-fg");
});

test("ContextMeter compact is a ring with a percentage and a breakdown card on focus", async () => {
  render(<HorizonProvider><ContextMeter compact /></HorizonProvider>);
  const trigger = screen.getByRole("button", { name: /context/i });
  expect(trigger.textContent).toContain("42%");
  expect(trigger.getAttribute("aria-label")).toContain("84.2k of 200k tokens");
  await userEvent.tab();
  expect(document.activeElement).toBe(trigger);
  expect(await screen.findByText("84.2k / 200k tokens")).toBeTruthy();
});

/* ---- InlineSuggestion ---- */

test("InlineSuggestion default shows the hint with Kbd keys and keyshortcuts while pending", () => {
  render(<InlineSuggestion />);
  const root = screen.getByRole("group", { name: /suggestion/i });
  expect(root.getAttribute("aria-keyshortcuts")).toBe("Tab Escape Alt+ArrowDown");
  expect(root.hasAttribute("data-hz-owns-escape")).toBe(true);
  expect(root.querySelectorAll("kbd").length).toBeGreaterThanOrEqual(4);
  expect(root.textContent).toContain("1/3");
  expect(root.textContent).not.toContain("⌥]");
});

test("InlineSuggestion Tab accepts once, then Tab is native (no trap)", () => {
  const onAccept = vi.fn();
  render(<InlineSuggestion onAccept={onAccept} />);
  const root = screen.getByRole("group", { name: /suggestion/i });
  expect(fireEvent.keyDown(root, { key: "Tab" })).toBe(false); // preventDefault while pending
  expect(onAccept).toHaveBeenCalledTimes(1);
  expect(fireEvent.keyDown(root, { key: "Tab" })).toBe(true); // not prevented afterwards
  expect(onAccept).toHaveBeenCalledTimes(1);
  expect(root.hasAttribute("data-hz-owns-escape")).toBe(false);
  expect(root.hasAttribute("aria-keyshortcuts")).toBe(false);
  expect(screen.getByRole("status").textContent).toMatch(/accepted/i);
});

test("InlineSuggestion Shift+Tab is left alone while pending", () => {
  const onAccept = vi.fn();
  render(<InlineSuggestion onAccept={onAccept} />);
  expect(fireEvent.keyDown(screen.getByRole("group", { name: /suggestion/i }), { key: "Tab", shiftKey: true })).toBe(true);
  expect(onAccept).not.toHaveBeenCalled();
});

test("InlineSuggestion Escape dismisses and stops owning Escape", () => {
  const onReject = vi.fn();
  const { container } = render(<InlineSuggestion onReject={onReject} />);
  const root = screen.getByRole("group", { name: /suggestion/i });
  fireEvent.keyDown(root, { key: "Escape" });
  expect(onReject).toHaveBeenCalledTimes(1);
  expect(root.hasAttribute("data-hz-owns-escape")).toBe(false);
  expect(container.querySelector("[data-suggestion-line]")).toBeNull();
  fireEvent.keyDown(root, { key: "Escape" });
  expect(onReject).toHaveBeenCalledTimes(1);
});

test("InlineSuggestion Alt+ArrowDown cycles to the next suggestion", () => {
  const onNext = vi.fn();
  render(<InlineSuggestion onNext={onNext} />);
  const root = screen.getByRole("group", { name: /suggestion/i });
  fireEvent.keyDown(root, { key: "ArrowDown", altKey: true });
  expect(onNext).toHaveBeenCalledTimes(1);
  fireEvent.keyDown(root, { key: "ArrowDown" });
  expect(onNext).toHaveBeenCalledTimes(1);
});

test("InlineSuggestion with a single suggestion has no next binding", () => {
  const onNext = vi.fn();
  render(<InlineSuggestion onNext={onNext} index={1} total={1} />);
  const root = screen.getByRole("group", { name: /suggestion/i });
  expect(root.getAttribute("aria-keyshortcuts")).toBe("Tab Escape");
  fireEvent.keyDown(root, { key: "ArrowDown", altKey: true });
  expect(onNext).not.toHaveBeenCalled();
});

test("InlineSuggestion ghost lines are italic and subtle with the AI bar, and settle to code once accepted", () => {
  const { container } = render(<InlineSuggestion />);
  const lines = container.querySelectorAll("[data-suggestion-line]");
  expect(lines).toHaveLength(4);
  expect(lines[0].className).toContain("italic");
  expect(lines[0].className).toContain("text-hz-fg-subtle");
  expect(lines[0].innerHTML).toContain("bg-hz-ai");
  fireEvent.keyDown(screen.getByRole("group", { name: /suggestion/i }), { key: "Tab" });
  expect(container.querySelector("[data-suggestion-line]")).toBeNull();
  expect(container.textContent).toContain("return Receipt");
});

/* ---- SelectionToolbar ---- */

test("SelectionToolbar default has the five actions and the Describe edits field", () => {
  render(<SelectionToolbar />);
  for (const n of ["Ask", "Explain", "Refactor", "Add to chat", "Copy"]) expect(screen.getByRole("button", { name: new RegExp(n) })).toBeTruthy();
  expect(screen.getByRole("button", { name: /Describe edits/ })).toBeTruthy();
  expect(screen.getByText("rates.lookup(currency)")).toBeTruthy();
});

test("SelectionToolbar Describe edits fires with the selection", async () => {
  const onAction = vi.fn();
  render(<SelectionToolbar onAction={onAction} text="foo.bar()" />);
  await userEvent.click(screen.getByRole("button", { name: /Describe edits/ }));
  expect(onAction).toHaveBeenCalledWith("describe", "foo.bar()");
});

test("SelectionToolbar open=false shows only the text; custom actions expose shortcuts", () => {
  const { rerender } = render(<SelectionToolbar open={false} />);
  expect(screen.queryByRole("button", { name: /Explain/ })).toBeNull();
  rerender(<SelectionToolbar actions={[{ id: "doc", label: "Document", shortcut: "⌘D", ai: true }]} />);
  const btn = screen.getByRole("button", { name: /Document/ });
  expect(btn.getAttribute("aria-keyshortcuts")).toBe("Meta+D");
});

test("SelectionToolbar is one tab stop with arrow navigation and sizes to its content", async () => {
  const { container } = render(<SelectionToolbar />);
  const bar = screen.getByRole("toolbar", { name: /selection/i });
  const buttons = within(bar).getAllByRole("button");
  expect(buttons.filter((b) => b.getAttribute("tabindex") === "0")).toHaveLength(1);
  buttons[0].focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(buttons[1]);
  await userEvent.keyboard("{End}");
  expect(document.activeElement).toBe(buttons[buttons.length - 1]);
  expect(container.innerHTML).not.toContain("w-[148px]");
  expect(bar.className).not.toMatch(/\bw-\[/);
});

test("SelectionToolbar keeps multi-character key names whole", () => {
  render(<SelectionToolbar actions={[{ id: "a", label: "Accept", shortcut: "⌥Tab" }, { id: "b", label: "Esc", shortcut: "Tab" }]} />);
  const keys = (name: string) => [...screen.getByRole("button", { name: new RegExp(name) }).querySelectorAll("kbd")].map((k) => k.textContent);
  expect(keys("Accept")).toEqual(["⌥", "Tab"]);
  expect(keys("Esc")).toEqual(["Tab"]);
  expect(screen.getByRole("button", { name: /Accept/ }).getAttribute("aria-keyshortcuts")).toBe("Alt+Tab");
});

test("SelectionToolbar anchor below places the toolbar after the text", () => {
  const { container } = render(<SelectionToolbar anchor="below" />);
  const text = container.querySelector("[data-selection-text]")!;
  const group = screen.getByRole("toolbar", { name: /selection/i });
  expect(text.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

/* ---- TokenUsage ---- */

test("TokenUsage shows formatted stats, budget and trend", () => {
  const { container } = render(<TokenUsage />);
  expect(screen.getByText("$18.42")).toBeTruthy();
  expect(screen.getByText("1.24M")).toBeTruthy();
  expect(screen.getByText("182k")).toBeTruthy();
  expect(screen.getByText("640k")).toBeTruthy();
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("18.42");
  expect(container.querySelector("svg[role=img]")).not.toBeNull();
});

test("TokenUsage budget turns warning at 80% and handles missing budget, history and an unknown currency", () => {
  const { container, rerender } = render(<TokenUsage cost={42} budget={50} />);
  expect(container.innerHTML).toContain("bg-hz-warning");
  rerender(<TokenUsage cost={18.42} budget={0} history={[]} currency="ZZZZ" />);
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(container.querySelector("svg[role=img]")).toBeNull();
  expect(container.textContent).toContain("18.42");
});

function StatefulDiff() {
  const [view, setView] = useState<"unified" | "split">("unified");
  return <DiffReview view={view} onViewChange={setView} />;
}
test("DiffReview controlled view switches layout", async () => {
  const { container } = render(<StatefulDiff />);
  await userEvent.click(screen.getByRole("radio", { name: "Split" }));
  expect(container.querySelector("[data-split-row]")).not.toBeNull();
  expect(within(container).getByRole("radio", { name: "Split" }).getAttribute("data-state")).toBe("on");
});
