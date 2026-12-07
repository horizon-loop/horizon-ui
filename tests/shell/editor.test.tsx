import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HorizonProvider, EditorTabs, CodeEditor, Minimap, Terminal, parseAnsi, ProblemsList, PathBar, AppFrame, SettingsLayout } from "../../src";

/** The close glyph is aria-hidden (R67), so it is reached by its label rather than by role. */
const closeBtn = (name: string) => screen.getByLabelText(name);

test("EditorTabs activate and close", async () => {
  const onActiveChange = vi.fn(); const onClose = vi.fn();
  render(<EditorTabs tabs={[{ id: "a", label: "A.kt" }, { id: "b", label: "B.kt" }]} defaultActive="a" onActiveChange={onActiveChange} onClose={onClose} />);
  await userEvent.click(screen.getByRole("tab", { name: /B.kt/ }));
  expect(onActiveChange).toHaveBeenCalledWith("b", expect.objectContaining({ source: "user" }));
  await userEvent.click(closeBtn("Close B.kt"));
  expect(onClose).toHaveBeenCalledWith("b");
});

test("EditorTabs is a roving horizontal tablist with Delete/Backspace close", async () => {
  const onClose = vi.fn();
  render(<EditorTabs tabs={[{ id: "a", label: "A.kt" }, { id: "b", label: "B.kt" }, { id: "c", label: "C.kt", pinned: true }]} defaultActive="a" onClose={onClose} />);
  expect(screen.getByRole("tablist")).toBeTruthy();
  const tabs = screen.getAllByRole("tab");
  expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1]);
  tabs[0].focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(tabs[1]);
  expect(tabs[1].getAttribute("aria-selected")).toBe("false");
  expect(tabs[1].getAttribute("aria-keyshortcuts")).toBe("Delete");
  await userEvent.keyboard("{Delete}");
  expect(onClose).toHaveBeenCalledWith("b");
  await userEvent.keyboard("{End}{Backspace}");
  expect(onClose).toHaveBeenCalledTimes(1); // pinned tab never closes
  expect(tabs[2].getAttribute("aria-keyshortcuts")).toBeNull();
  await userEvent.keyboard("{Home}");
  expect(document.activeElement).toBe(tabs[0]);
});

test("EditorTabs close glyph is aria-hidden and tab-skipped; dirty tabs announce their state", () => {
  render(<EditorTabs tabs={[{ id: "a", label: "A.kt", dirty: true }, { id: "p", label: "P.md", pinned: true }, { id: "v", label: "V.kt", preview: true }]} defaultActive="a" />);
  const close = closeBtn("Close A.kt");
  expect(close.getAttribute("aria-hidden")).toBe("true");
  expect(close.tabIndex).toBe(-1);
  expect(screen.getByRole("tab", { name: /A.kt.*unsaved/ })).toBeTruthy();
  expect(screen.queryByLabelText("Close P.md")).toBeNull();
  expect(screen.getByText("V.kt").className).toContain("italic");
});

test("EditorTabs is controlled by active", async () => {
  const onActiveChange = vi.fn();
  render(<EditorTabs tabs={[{ id: "a", label: "A.kt" }, { id: "b", label: "B.kt" }]} active="a" onActiveChange={onActiveChange} />);
  await userEvent.click(screen.getByRole("tab", { name: /B.kt/ }));
  expect(onActiveChange).toHaveBeenCalledWith("b", expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("tab", { name: /A.kt/ }).getAttribute("aria-selected")).toBe("true");
});

test("CodeEditor renders line numbers and toggles breakpoints", async () => {
  const onToggleBreakpoint = vi.fn();
  render(<CodeEditor code={"a\nb\nc"} language="plain" onToggleBreakpoint={onToggleBreakpoint} />);
  expect(screen.getByText("3")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Toggle breakpoint on line 2" }));
  expect(onToggleBreakpoint).toHaveBeenCalledWith(2);
  expect(screen.getByRole("button", { name: "Toggle breakpoint on line 2" }).getAttribute("aria-pressed")).toBe("true");
});

test("CodeEditor breakpoints can be controlled", async () => {
  const onToggleBreakpoint = vi.fn();
  render(<CodeEditor code={"a\nb"} language="plain" breakpoints={[1]} onToggleBreakpoint={onToggleBreakpoint} />);
  await userEvent.click(screen.getByRole("button", { name: "Toggle breakpoint on line 2" }));
  expect(onToggleBreakpoint).toHaveBeenCalledWith(2);
  expect(screen.getByRole("button", { name: "Toggle breakpoint on line 2" }).getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("button", { name: "Toggle breakpoint on line 1" }).getAttribute("aria-pressed")).toBe("true");
});

test("CodeEditor line context menu toggles the right-clicked line's breakpoint, uncontrolled and controlled", async () => {
  const onToggleBreakpoint = vi.fn();
  const { unmount } = render(<CodeEditor code={"a\nb\nc"} language="plain" onToggleBreakpoint={onToggleBreakpoint} lineMenuItems={(n) => [{ id: "blame", label: `Blame line ${n}` }]} />);
  fireEvent.contextMenu(screen.getByRole("button", { name: "Toggle breakpoint on line 2" }));
  expect(await screen.findByRole("menuitem", { name: "Blame line 2" })).toBeTruthy();
  await userEvent.click(screen.getByRole("menuitem", { name: "Toggle breakpoint" }));
  expect(onToggleBreakpoint).toHaveBeenCalledWith(2);
  expect(screen.getByRole("button", { name: "Toggle breakpoint on line 2" }).getAttribute("aria-pressed")).toBe("true");
  unmount();

  const onControlled = vi.fn();
  render(<CodeEditor code={"a\nb\nc"} language="plain" breakpoints={[1]} onToggleBreakpoint={onControlled} />);
  fireEvent.contextMenu(screen.getByText("c"));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Toggle breakpoint" }));
  expect(onControlled).toHaveBeenCalledWith(3);
  expect(screen.getByRole("button", { name: "Toggle breakpoint on line 3" }).getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("button", { name: "Toggle breakpoint on line 1" }).getAttribute("aria-pressed")).toBe("true");
});

test("CodeEditor line context menu copies the line and the selection, and offers Go to definition only with a handler", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  const { unmount } = render(<CodeEditor code={"val rate = 1\nreturn rate"} language="plain" />);
  fireEvent.contextMenu(screen.getByText("return rate"));
  expect((await screen.findByRole("menuitem", { name: "Copy" })).getAttribute("aria-disabled")).toBe("true");
  expect(screen.queryByRole("menuitem", { name: "Go to definition" })).toBeNull();
  await userEvent.click(screen.getByRole("menuitem", { name: "Copy line 2" }));
  expect(writeText).toHaveBeenCalledWith("return rate");
  unmount();

  const onGoToDefinition = vi.fn();
  render(<CodeEditor code={"val rate = 1\nreturn rate"} language="plain" onGoToDefinition={onGoToDefinition} />);
  const text = screen.getByText("return rate").firstChild!;
  // jsdom has no caret-from-point API: point at offset 8 ("rate") the way a browser would.
  Object.defineProperty(document, "caretRangeFromPoint", { configurable: true, value: () => { const r = document.createRange(); r.setStart(text, 8); return r; } });
  const range = document.createRange(); range.setStart(text, 0); range.setEnd(text, 6);
  window.getSelection()!.removeAllRanges(); window.getSelection()!.addRange(range);
  fireEvent.contextMenu(screen.getByText("return rate"));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Copy" }));
  expect(writeText).toHaveBeenCalledWith("return");
  fireEvent.contextMenu(screen.getByText("return rate"));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Go to definition" }));
  expect(onGoToDefinition).toHaveBeenCalledWith({ line: 2, word: "rate" });
  Reflect.deleteProperty(document, "caretRangeFromPoint");
});

test("CodeEditor without a gutter keeps the native context menu", () => {
  render(<CodeEditor code={"a\nb"} language="plain" showGutter={false} />);
  expect(fireEvent.contextMenu(screen.getByText("b"))).toBe(true);
  expect(screen.queryByRole("menu")).toBeNull();
});

test("CodeEditor is a labelled read-only multiline textbox with demo defaults", () => {
  render(<CodeEditor />);
  const box = screen.getByRole("textbox", { name: "Code editor" });
  expect(box.getAttribute("aria-readonly")).toBe("true");
  expect(box.getAttribute("aria-multiline")).toBe("true");
  expect(screen.getByText("InvoiceService")).toBeTruthy();
  expect(screen.getByText("Tab to accept")).toBeTruthy();
});

test("CodeEditor aria-label is overridable", () => {
  render(<CodeEditor aria-label="Diff view" code="x" language="plain" />);
  expect(screen.getByRole("textbox", { name: "Diff view" })).toBeTruthy();
});

test("CodeEditor renders ghost suggestion", () => {
  render(<CodeEditor lines={[{ tokens: [{ text: "fun " }], ghost: "post(item: LineItem)" }]} />);
  expect(screen.getByText("post(item: LineItem)")).toBeTruthy();
});

test("CodeEditor marks diff lines, caret row, selection, hints and gutter toggle", () => {
  const { container } = render(
    <CodeEditor
      lines={[{ tokens: [{ text: "keep" }] }, { tokens: [{ text: "new" }], diff: "add", marker: "added" }, { tokens: [{ text: "old" }], diff: "remove", marker: "deleted" }, { tokens: [{ text: "mod" }], marker: "modified" }]}
      caretLine={11} selection={{ from: 12, to: 12 }} inlineHints={{ 11: <span>lens hint</span> }} firstLine={10}
    />,
  );
  expect(screen.getByText("lens hint")).toBeTruthy();
  expect(screen.getByText("10")).toBeTruthy();
  expect(container.querySelector('[data-diff="add"]')).toBeTruthy();
  expect(container.querySelector('[data-diff="remove"]')).toBeTruthy();
  expect(container.querySelector('[data-caret-line="true"]')).toBeTruthy();
  expect(container.querySelectorAll("[data-marker]").length).toBe(3);
});

test("CodeEditor hides gutter and minimap on request and shows them by default", () => {
  const { container, rerender } = render(<CodeEditor code="a" language="plain" showGutter={false} />);
  expect(screen.queryByRole("button", { name: /Toggle breakpoint/ })).toBeNull();
  expect(container.querySelector("[data-minimap]")).toBeNull();
  rerender(<CodeEditor code="a" language="plain" showMinimap />);
  expect(container.querySelector("[data-minimap]")).toBeTruthy();
});

test("CodeEditor caret stops blinking under reduced motion", () => {
  const mm = window.matchMedia;
  window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false, onchange: null })) as typeof window.matchMedia;
  try {
    const { container } = render(<CodeEditor code="a" language="plain" caretLine={1} />);
    const caret = container.querySelector("[data-caret]")!;
    expect(caret.className).not.toContain("animate-caret");
  } finally { window.matchMedia = mm; }
});

test("parseAnsi maps colours", () => {
  const lines = parseAnsi("\u001b[32mPASS\u001b[0m ok\n\u001b[31mFAIL\u001b[0m");
  expect(lines[1].tone).toBe("danger");
  expect(lines[0].tone).toBe("success");
  expect(lines[0].text).toBe("PASS ok");
});

test("parseAnsi handles bright, bold, dim, combined params and carries state across lines", () => {
  const l = parseAnsi("\u001b[1;93mwarn\u001b[0m\n\u001b[2mfaint\nstill faint\u001b[0m\n\u001b[94mblue\u001b[0m");
  expect(l[0].tone).toBe("warning");
  expect(l[0].segments![0].bold).toBe(true);
  expect(l[1].tone).toBe("muted");
  expect(l[2].tone).toBe("muted");
  expect(l[3].tone).toBe("info");
});

test("parseAnsi drops other escapes and plain lines have no tone", () => {
  const l = parseAnsi("a\u001b[2Kb\u001b[7mc\u001b[0m");
  expect(l[0].text).toBe("abc");
  expect(l[0].tone ?? "default").toBe("default");
});

test("Terminal never injects HTML from ansi text", () => {
  const { container } = render(<Terminal ansi={'\u001b[31m<img src=x onerror=alert(1)>\u001b[0m'} />);
  expect(container.querySelector("img")).toBeNull();
  expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeTruthy();
});

test("Terminal input calls onCommand", async () => {
  const onCommand = vi.fn();
  render(<Terminal input onCommand={onCommand} />);
  await userEvent.type(screen.getByRole("textbox", { name: /terminal input/i }), "git status{Enter}");
  expect(onCommand).toHaveBeenCalledWith("git status");
});

test("Terminal appends the command and clears the input; empty input is ignored", async () => {
  const onCommand = vi.fn();
  render(<Terminal input lines={[{ text: "ready", tone: "muted" }]} onCommand={onCommand} />);
  const box = screen.getByRole("textbox", { name: /terminal input/i }) as HTMLInputElement;
  await userEvent.type(box, "{Enter}");
  expect(onCommand).not.toHaveBeenCalled();
  await userEvent.type(box, "ls -la{Enter}");
  expect(box.value).toBe("");
  expect(screen.getByText("ls -la")).toBeTruthy();
});

test("Terminal default is a test run; tabs strip switches the active tab; ansi wins over lines", async () => {
  const { rerender } = render(<Terminal tabs={["Local", "Tests"]} />);
  expect(screen.getByText("./build test")).toBeTruthy();
  const tests = screen.getByRole("tab", { name: "Tests" });
  await userEvent.click(tests);
  expect(tests.getAttribute("aria-selected")).toBe("true");
  rerender(<Terminal ansi="only this" lines={[{ text: "ignored" }]} />);
  expect(screen.getByText("only this")).toBeTruthy();
  expect(screen.queryByText("ignored")).toBeNull();
});

test("Terminal renders every tone, prompt and cwd", () => {
  const tones = ["default", "muted", "success", "warning", "danger", "info", "accent"] as const;
  const { container } = render(<Terminal cwd="~/app" prompt=">" lines={[{ text: "cmd", prompt: true }, ...tones.map((tone) => ({ text: `t-${tone}`, tone }))]} />);
  expect(screen.getByText("~/app")).toBeTruthy();
  expect(container.querySelectorAll("[data-tone]").length).toBe(8);
});

test("ProblemsList summary and open", async () => {
  const onOpen = vi.fn();
  render(<ProblemsList problems={[{ id: "1", severity: "error", message: "Cannot find RateTable", file: "A.kt", line: 3 }]} onOpen={onOpen} />);
  expect(screen.getByText(/1 error/)).toBeTruthy();
  await userEvent.click(screen.getByText("Cannot find RateTable"));
  expect(onOpen).toHaveBeenCalled();
});

test("ProblemsList default groups 7 problems by file with a summary", () => {
  render(<HorizonProvider><ProblemsList /></HorizonProvider>);
  expect(screen.getByText(/3 errors · 4 warnings/)).toBeTruthy();
  expect(screen.getAllByRole("treeitem", { name: /^\w+\.\w+/ }).length).toBeGreaterThanOrEqual(3);
});

test("ProblemsList flat mode, quick fix and every severity", async () => {
  const onQuickFix = vi.fn();
  const problems = (["error", "warning", "info", "hint"] as const).map((severity, i) => ({
    id: String(i), severity, message: `msg-${severity}`, file: "A.kt", line: i + 1, column: 2, source: "lint", quickFix: i === 1 ? "Add import" : undefined,
  }));
  render(<HorizonProvider><ProblemsList problems={problems} groupByFile={false} onQuickFix={onQuickFix} /></HorizonProvider>);
  for (const s of ["error", "warning", "info", "hint"]) expect(screen.getByText(`msg-${s}`)).toBeTruthy();
  expect(screen.getByText("2:2")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: /Add import/ }));
  expect(onQuickFix).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }));
  expect(screen.getByText(/1 error · 1 warning/)).toBeTruthy();
});

test("ProblemsList with nothing shows an empty summary", () => {
  render(<ProblemsList problems={[]} />);
  expect(screen.getByText("No problems")).toBeTruthy();
});

test("ProblemsList file groups collapse", async () => {
  render(<ProblemsList problems={[{ id: "1", severity: "warning", message: "Unused variable", file: "A.kt", line: 3 }]} />);
  await userEvent.click(screen.getByRole("treeitem", { name: /A\.kt/ }));
  expect(screen.queryByText("Unused variable")).toBeNull();
});

test("Minimap and PathBar render defaults", () => {
  render(<><Minimap /><PathBar /></>);
  expect(screen.getByText("post()")).toBeTruthy();
});

test("PathBar marks the last segment as current and takes custom segments", () => {
  render(<PathBar segments={[{ label: "src", kind: "folder" }, { label: "a.ts", kind: "ts" }, { label: "run()", icon: <i data-testid="ic" /> }]} />);
  const nav = screen.getByRole("navigation", { name: "Code path" });
  expect(within(nav).getByText("run()").closest("[aria-current]")).toBeTruthy();
  expect(screen.getByTestId("ic")).toBeTruthy();
});

test("Minimap draws one row per line and a viewport", () => {
  const { container } = render(<Minimap lines={[{ tokens: [{ text: "  a", kind: "keyword" }] }, { tokens: [] }]} viewport={{ from: 1, to: 2 }} />);
  expect(container.querySelectorAll("[data-minimap-row]").length).toBe(2);
  expect(container.querySelector("[data-minimap-viewport]")).toBeTruthy();
});

test("className and ref reach the root of each surface", () => {
  const div = () => ({ current: null as HTMLDivElement | null });
  const refs = { tabs: div(), ed: div(), term: div(), pl: div(), mm: div(), pb: { current: null as HTMLElement | null }, af: div(), sl: div() };
  render(<HorizonProvider><EditorTabs className="x1" ref={refs.tabs} /><CodeEditor className="x2" ref={refs.ed} /><Terminal className="x3" ref={refs.term} /><ProblemsList className="x4" ref={refs.pl} /><PathBar className="x5" ref={refs.pb} /><Minimap className="x6" ref={refs.mm} /><AppFrame className="x7" ref={refs.af} /><SettingsLayout className="x8" ref={refs.sl} /></HorizonProvider>);
  expect(refs.tabs.current!.className).toContain("x1");
  expect(refs.ed.current!.className).toContain("x2");
  expect(refs.term.current!.className).toContain("x3");
  expect(refs.pl.current!.className).toContain("x4");
  expect(refs.pb.current!.className).toContain("x5");
  expect(refs.mm.current!.className).toContain("x6");
  expect(refs.af.current!.className).toContain("x7");
  expect(refs.sl.current!.className).toContain("x8");
});

/* ---- review round 1 ---- */

test("CodeEditor gutter is a labelled group with one tab stop and vertical arrow navigation", async () => {
  const onToggleBreakpoint = vi.fn();
  render(<CodeEditor code={"a\nb\nc\nd"} language="plain" onToggleBreakpoint={onToggleBreakpoint} />);
  const group = screen.getByRole("group", { name: "Breakpoints" });
  const buttons = within(group).getAllByRole("button");
  expect(buttons.length).toBe(4);
  expect(buttons.filter((b) => b.tabIndex === 0).length).toBe(1);
  buttons[0].focus();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  expect(document.activeElement).toBe(buttons[2]);
  await userEvent.keyboard("{Enter}");
  expect(onToggleBreakpoint).toHaveBeenCalledWith(3);
  await userEvent.keyboard("{End}");
  expect(document.activeElement).toBe(buttons[3]);
  expect(buttons.filter((b) => b.tabIndex === 0).length).toBe(1);
});

test("CodeEditor gutter tab stop starts on the caret line", () => {
  render(<CodeEditor code={"a\nb\nc"} language="plain" caretLine={2} />);
  expect(screen.getByRole("button", { name: "Toggle breakpoint on line 2" }).tabIndex).toBe(0);
});

test("CodeEditor textbox value excludes line numbers, signs, chips and hints", () => {
  const { container } = render(<CodeEditor code={"alpha\nbeta"} language="plain" />);
  expect(screen.getByRole("textbox", { name: "Code editor" }).textContent).toBe("alphabeta");
  expect(container.querySelector('[role="group"]')!.contains(screen.getByRole("textbox"))).toBe(false);
  const { container: c2 } = render(
    <CodeEditor lines={[{ tokens: [{ text: "x" }], diff: "add", ghost: "g" }, { tokens: [{ text: "y" }] }]} inlineHints={{ 2: <span>hint</span> }} />,
  );
  const box = within(c2).getByRole("textbox");
  expect(box.textContent).not.toMatch(/Tab to accept|hint|\+|[12]/);
  expect(box.getAttribute("aria-keyshortcuts")).toBeNull();
  expect(within(c2).getByText("Tab to accept")).toBeTruthy();
  expect(within(c2).getByText("hint")).toBeTruthy();
});

test("CodeEditor textbox is focusable", () => {
  render(<CodeEditor code="a" language="plain" />);
  expect(screen.getByRole("textbox", { name: "Code editor" }).tabIndex).toBe(0);
});

function ClosingTabs({ ids }: { ids: string[] }) {
  const [tabs, setTabs] = useState(ids.map((id) => ({ id, label: `${id}.kt` })));
  return <EditorTabs tabs={tabs} defaultActive={ids[0]} onClose={(id) => setTabs((t) => t.filter((x) => x.id !== id))} />;
}

test("EditorTabs moves focus to the next tab after a keyboard close, or the previous when the last closed", async () => {
  render(<ClosingTabs ids={["a", "b", "c"]} />);
  screen.getByRole("tab", { name: "b.kt" }).focus();
  await userEvent.keyboard("{Delete}");
  expect(screen.queryByRole("tab", { name: "b.kt" })).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("tab", { name: "c.kt" }));
  await userEvent.keyboard("{Backspace}");
  expect(document.activeElement).toBe(screen.getByRole("tab", { name: "a.kt" }));
  expect(screen.getByRole("tab", { name: "a.kt" }).tabIndex).toBe(0);
});

test("EditorTabs tab text is 13px", () => {
  render(<EditorTabs tabs={[{ id: "a", label: "A.kt" }]} />);
  expect(screen.getByRole("tab").className).toContain("text-hz-base");
});

test("Terminal input shows a focus ring and a solid caret only while focused", () => {
  const { container } = render(<Terminal input />);
  const box = screen.getByRole("textbox", { name: /terminal input/i });
  const caret = container.querySelector("[data-caret]")!;
  expect(caret.getAttribute("data-caret-state")).toBe("idle");
  fireEvent.focus(box);
  expect(caret.getAttribute("data-caret-state")).toBe("focused");
  expect(container.querySelector("[data-hz-focused]")).toBeTruthy();
  fireEvent.blur(box);
  expect(caret.getAttribute("data-caret-state")).toBe("idle");
  expect(container.querySelector("[data-hz-focused]")).toBeNull();
});

test("Terminal caret is clipped to the input and tracks its scroll", () => {
  const { container } = render(<Terminal input />);
  const caret = container.querySelector("[data-caret]")!;
  expect(caret.parentElement!.className).toContain("overflow-hidden");
  const box = screen.getByRole("textbox", { name: /terminal input/i }) as HTMLInputElement;
  Object.defineProperty(box, "scrollLeft", { value: 40, configurable: true });
  fireEvent.scroll(box);
  expect((caret as HTMLElement).style.left).toContain("40px");
});

test("Terminal session tabs are a tablist whose active tab controls the output panel and use roving arrows", async () => {
  render(<HorizonProvider><Terminal tabs={["Local", "Tests", "Logs"]} /></HorizonProvider>);
  expect(screen.getByRole("tablist", { name: "Terminal sessions" })).toBeTruthy();
  const tabs = screen.getAllByRole("tab");
  expect(tabs[0].getAttribute("aria-controls")).toBe(screen.getByRole("tabpanel").id);
  tabs[0].focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(tabs[1]);
  expect(tabs[1].getAttribute("aria-selected")).toBe("true");
  expect(tabs[1].getAttribute("aria-controls")).toBe(screen.getByRole("tabpanel").id);
});

test("Terminal muted tone and ProblemsList position use the muted foreground (contrast)", () => {
  const { container } = render(<><Terminal lines={[{ text: "quiet", tone: "muted" }]} /><ProblemsList problems={[{ id: "1", severity: "info", message: "m", file: "a.kt", line: 3, column: 4 }]} /></>);
  expect(screen.getByText("quiet").closest("[data-tone]")!.className).toContain("text-hz-fg-muted");
  expect(screen.getByText("3:4").className).toContain("text-hz-fg-muted");
  expect(container.querySelector("[role=log] .text-hz-fg-subtle, [role=log].text-hz-fg-subtle")).toBeNull();
});

test("parseAnsi ignores 256-colour and truecolour sub-parameters", () => {
  const l = parseAnsi("\u001b[38;5;196mred?\u001b[0m \u001b[38;2;10;200;30mgreen?\u001b[0m \u001b[48;5;21;32mok\u001b[0m");
  expect(l[0].text).toBe("red? green? ok");
  const [a, b] = [parseAnsi("\u001b[38;5;2mx")[0], parseAnsi("\u001b[38;2;1;2;31my")[0]];
  expect(a.tone ?? "default").toBe("default");
  expect(b.tone ?? "default").toBe("default");
  expect(parseAnsi("\u001b[48;5;21;32mok")[0].tone).toBe("success");
});

test("parseAnsi strips OSC, charset selects and private or unknown CSI", () => {
  expect(parseAnsi("\u001b]8;;https://example.com\u0007link\u001b]8;;\u0007")[0].text).toBe("link");
  expect(parseAnsi("\u001b]0;window title\u001b\\after")[0].text).toBe("after");
  expect(parseAnsi("\u001b(Bplain\u001b[>4;1mtext\u001b[?25l!\u001b[1 q?")[0].text).toBe("plaintext!?");
  expect(parseAnsi("a\u001b[>4;1mb")[0].tone ?? "default").toBe("default");
  expect(parseAnsi("a\u001b[>4;1mb")[0].segments).toBeUndefined();
});

/* ---- review round 2 ---- */

const LONG = "x".repeat(120);

test("CodeEditor wrap: decorations never size the track and sit at the row end", () => {
  const { container } = render(
    <CodeEditor wrap lines={[{ tokens: [{ text: LONG }], diff: "add", ghost: " more" }, { tokens: [{ text: LONG }] }]} inlineHints={{ 2: <span>hint</span> }} />,
  );
  const cells = container.querySelectorAll("[data-decoration]");
  expect(cells.length).toBe(2);
  for (const c of cells) {
    expect(c.className).toContain("min-w-0");
    expect(c.className).toContain("overflow-hidden");
    expect(c.className).toContain("justify-end");
  }
  expect(container.querySelector("[data-spacer]")).toBeNull();
});

test("CodeEditor diff sign has its own cell, never inside a decoration cell with a spacer", () => {
  const { container } = render(<CodeEditor lines={[{ tokens: [{ text: LONG }], diff: "add", ghost: "g" }]} />);
  const sign = container.querySelector("[data-diff-sign]")!;
  expect(sign.closest("[data-decoration]")).toBeNull();
  expect(container.querySelector("[data-decoration] [data-spacer]")).toBeTruthy();
});

test("CodeEditor spacer counts a tab with the same width the rows render (tab-size 4)", () => {
  const { container } = render(<CodeEditor lines={[{ tokens: [{ text: "\tab" }], ghost: "g" }]} />);
  expect((container.querySelector("[data-line]") as HTMLElement).className).toContain("[tab-size:4]");
  expect((container.querySelector("[data-spacer]") as HTMLElement).style.width).toBe("7ch");
});

test("CodeEditor inline hints name their line for assistive tech", () => {
  render(<CodeEditor lines={[{ tokens: [{ text: "a" }] }, { tokens: [{ text: "b" }] }]} inlineHints={{ 2: <span>hint</span> }} />);
  expect(screen.getByText("hint").parentElement!.textContent).toBe("Line 2: hint");
});

test("Terminal state=focused renders the focused input look statically and reserves caret room", () => {
  const { container } = render(<Terminal input state="focused" />);
  expect(container.querySelector("[data-caret]")!.getAttribute("data-caret-state")).toBe("focused");
  expect(container.querySelector("[data-hz-focused]")).toBeTruthy();
  expect(screen.getByRole("textbox", { name: /terminal input/i }).className).toContain("pr-[1ch]");
});

test("default problems: the lookup error points at its column", () => {
  render(<HorizonProvider><ProblemsList /></HorizonProvider>);
  expect(screen.getByText("9:26")).toBeTruthy();
});
