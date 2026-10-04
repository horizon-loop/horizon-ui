import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Markdown, ThoughtTrace, StreamedAnswer, AgentStatus, HorizonProvider } from "../../src";

test("Markdown renders inline formatting and escapes HTML", () => {
  const { container } = render(<Markdown source={"**bold** and `code` <script>x</script>\n\n- one\n- two"} />);
  expect(container.querySelector("strong")!.textContent).toBe("bold");
  expect(container.querySelector("code")!.textContent).toBe("code");
  expect(container.querySelector("script")).toBeNull();
  expect(container.querySelectorAll("li")).toHaveLength(2);
});

test("Markdown fenced code block", () => {
  const { container } = render(<Markdown source={"```kotlin\nval x = 1\n```"} />);
  expect(container.textContent).toContain("val x = 1");
  expect(container.querySelector("pre")).not.toBeNull();
});

test("Markdown blocks: heading, ordered list, quote, table", () => {
  const src = "### Plan\n\n1. first\n2. second\n\n> careful here\n\n| File | Change |\n|---|---|\n| A.kt | edit |\n| B.kt | add |";
  const { container } = render(<Markdown source={src} />);
  expect(container.querySelector("h3")!.textContent).toBe("Plan");
  expect(container.querySelector("ol")!.querySelectorAll("li")).toHaveLength(2);
  expect(container.querySelector("blockquote")!.textContent).toBe("careful here");
  expect(container.querySelectorAll("th")).toHaveLength(2);
  expect(container.querySelectorAll("tbody tr")).toHaveLength(2);
});

test("Markdown links: http(s) get rel, unsafe schemes render as text (R85)", () => {
  const { container } = render(<Markdown source={"[docs](https://example.com/a) [bad](javascript:alert(1)) [rel](./notes.md) [mail](mailto:a@b.co)"} />);
  const anchors = [...container.querySelectorAll("a")];
  expect(anchors.map((a) => a.getAttribute("href"))).toEqual(["https://example.com/a", "./notes.md", "mailto:a@b.co"]);
  expect(anchors[0].getAttribute("rel")).toBe("noopener noreferrer");
  expect(container.textContent).toContain("bad");
  expect(container.innerHTML).not.toContain("javascript:");
});

test("Markdown copy code button", async () => {
  const onCopyCode = vi.fn();
  render(<Markdown source={"```kotlin\nval x = 1\n```"} onCopyCode={onCopyCode} />);
  await userEvent.click(screen.getByRole("button", { name: /copy/i }));
  expect(onCopyCode).toHaveBeenCalledWith("val x = 1");
});

test("ThoughtTrace settles after simulated steps", () => {
  vi.useFakeTimers();
  const onSettled = vi.fn();
  render(<ThoughtTrace simulate onSettled={onSettled} steps={[{ id: "1", label: "Reading files", status: "pending" }, { id: "2", label: "Planning edit", status: "pending" }]} />);
  expect(screen.getByText("Thinking…")).toBeTruthy();
  act(() => vi.advanceTimersByTime(5000));
  expect(onSettled).toHaveBeenCalled();
  expect(screen.getByText(/Thought for/)).toBeTruthy();
  vi.useRealTimers();
});

test("ThoughtTrace collapses", async () => {
  const onCollapsedChange = vi.fn();
  render(<ThoughtTrace simulate={false} onCollapsedChange={onCollapsedChange} />);
  await userEvent.click(screen.getByRole("button", { name: /thinking|thought/i }));
  expect(onCollapsedChange).toHaveBeenCalled();
});

test("ThoughtTrace variants render their content and step status reaches AT as text", () => {
  const { container, rerender } = render(<ThoughtTrace simulate={false} variant="steps" steps={[{ id: "1", label: "Read RateTable.kt", status: "done" }, { id: "2", label: "Plan edit", status: "active" }]} />);
  expect(container.textContent).toContain("Completed");
  expect(container.textContent).toContain("In progress");
  rerender(<ThoughtTrace simulate={false} variant="reasoning" reasoning="RateTable already caches lookups." elapsedMs={8000} />);
  expect(screen.getByText("RateTable already caches lookups.")).toBeTruthy();
  expect(screen.getByText("Thought for 8s")).toBeTruthy();
  rerender(<ThoughtTrace simulate={false} variant="search" sources={[{ title: "Rate table notes", url: "https://example.com/n" }, { title: "Billing glossary" }]} elapsedMs={3000} />);
  expect(screen.getByText("Rate table notes")).toBeTruthy();
  expect(screen.getByText(/2 sources/)).toBeTruthy();
  rerender(<ThoughtTrace simulate={false} variant="coding" elapsedMs={3000} />);
  expect(container.querySelector("pre")).not.toBeNull();
});

test("ThoughtTrace controlled collapsed hides the body", () => {
  render(<ThoughtTrace simulate={false} collapsed steps={[{ id: "1", label: "Read RateTable.kt", status: "done" }]} />);
  expect(screen.queryByText("Read RateTable.kt")).toBeNull();
  expect(screen.getByRole("button", { name: /thinking|thought/i }).getAttribute("aria-expanded")).toBe("false");
});

test("ThoughtTrace simulate reveals instantly under reduced motion and clears timers on unmount", () => {
  vi.useFakeTimers();
  const onSettled = vi.fn();
  render(<HorizonProvider reducedMotion><ThoughtTrace simulate onSettled={onSettled} /></HorizonProvider>);
  expect(onSettled).toHaveBeenCalled();
  expect(screen.getByText(/Thought/)).toBeTruthy();
  vi.useRealTimers();
  vi.useFakeTimers();
  const { unmount } = render(<ThoughtTrace simulate />);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
  vi.useRealTimers();
});

test("StreamedAnswer simulate reveals all content and shows follow-ups", () => {
  vi.useFakeTimers();
  const onDone = vi.fn();
  render(<StreamedAnswer simulate content="Refactor complete." followUps={["Run tests"]} onDone={onDone} />);
  act(() => vi.advanceTimersByTime(2000));
  expect(onDone).toHaveBeenCalled();
  expect(screen.getByText("Refactor complete.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Run tests" })).toBeTruthy();
  vi.useRealTimers();
});

test("StreamedAnswer streaming=true renders content as-is with a caret", () => {
  const { container } = render(<StreamedAnswer streaming simulate={false} content="Partial answ" />);
  expect(container.textContent).toContain("Partial answ");
  expect(container.querySelector("[data-hz-caret]")).not.toBeNull();
  expect(container.firstElementChild!.getAttribute("aria-busy")).toBe("true");
});

test("StreamedAnswer announces once when streaming ends and shows no caret then", () => {
  const { container, rerender } = render(<StreamedAnswer streaming simulate={false} content="Partial answ" followUps={["Run tests"]} />);
  expect(screen.queryByRole("button", { name: "Run tests" })).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("");
  rerender(<StreamedAnswer streaming={false} simulate={false} content="Partial answer." followUps={["Run tests"]} />);
  expect(screen.getByRole("status").textContent).toMatch(/complete/i);
  expect(container.querySelector("[data-hz-caret]")).toBeNull();
  expect(container.firstElementChild!.getAttribute("aria-busy")).toBe("false");
  expect(screen.getByRole("button", { name: "Run tests" })).toBeTruthy();
});

test("StreamedAnswer follow-up and sources", async () => {
  const onFollowUp = vi.fn();
  render(<StreamedAnswer simulate={false} content="Done." sources={[{ id: "1", title: "RateTable.kt", url: "https://example.com/r" }]} followUps={["Run tests"]} onFollowUp={onFollowUp} />);
  await userEvent.click(screen.getByRole("button", { name: "Run tests" }));
  expect(onFollowUp).toHaveBeenCalledWith("Run tests");
  expect(screen.getByRole("link", { name: /RateTable\.kt/ }).getAttribute("rel")).toBe("noopener noreferrer");
});

test("StreamedAnswer simulate is instant under reduced motion and clears timers on unmount", () => {
  vi.useFakeTimers();
  const onDone = vi.fn();
  render(<HorizonProvider reducedMotion><StreamedAnswer simulate content="Refactor complete." onDone={onDone} /></HorizonProvider>);
  expect(screen.getByText("Refactor complete.")).toBeTruthy();
  expect(onDone).toHaveBeenCalled();
  vi.useRealTimers();
  vi.useFakeTimers();
  const { unmount } = render(<StreamedAnswer simulate content="A long answer that keeps streaming for a while." />);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
  vi.useRealTimers();
});

test("AgentStatus shows state label", () => {
  render(<AgentStatus state="waiting" name="Apollo" />);
  expect(screen.getByText(/Waiting/i)).toBeTruthy();
});

test("AgentStatus labels every state as text, with detail, model and elapsed", () => {
  const labels = { idle: /Idle/, thinking: /Thinking/, acting: /Working/, waiting: /Waiting/, error: /Error/, done: /Done/ } as const;
  for (const [state, re] of Object.entries(labels)) {
    const { unmount } = render(<AgentStatus state={state as keyof typeof labels} elapsedMs={65000} />);
    expect(screen.getByRole("status").textContent).toMatch(re);
    unmount();
  }
  render(<AgentStatus />);
  expect(screen.getByText("Apollo")).toBeTruthy();
  expect(screen.getByText("Editing InvoiceService.kt")).toBeTruthy();
  expect(screen.getByText("apollo-deep")).toBeTruthy();
});

test("AgentStatus compact is a single row and shows elapsed mm:ss", () => {
  const { container } = render(<AgentStatus compact elapsedMs={65000} />);
  expect(container.textContent).toContain("01:05");
  expect(container.firstElementChild!.className).toContain("h-6");
});

// ---- Task 24 review round 1 ----
import { isSafeUrl, isExternalUrl } from "../../src/components/ai/safeUrl";
import { renderToStaticMarkup } from "react-dom/server";
import { useReducedMotion } from "../../src/lib/useReducedMotion";

test("safeUrl rejects control-character, backslash and protocol-relative bypasses", () => {
  for (const bad of ["\u0001javascript:alert(1)", "\u0001data:text/html,x", "/\\evil.example/p", "\\\\evil.example", "//evil.example", "  javascript:x", "java\tscript:x", "java\nscript:x", "data:text/html,x", "vbscript:x"]) {
    expect(isSafeUrl(bad), JSON.stringify(bad)).toBe(false);
  }
  for (const ok of ["https://example.com", " https://example.com ", "mailto:a@b.co", "./a.md", "/docs/a", "#top", "notes.md"]) {
    expect(isSafeUrl(ok), ok).toBe(true);
  }
  expect(isExternalUrl("\u0001https://x.co")).toBe(true);
});

test("Markdown renders bypass attempts as text", () => {
  const { container } = render(<Markdown source={"[a](\u0001javascript:alert(1)) [b](/\\evil.example/p) [c](\u0001data:text/html,x)"} />);
  expect(container.querySelectorAll("a")).toHaveLength(0);
  expect(container.textContent).toContain("a b c");
});

test("StreamedAnswer streaming with empty content shows an idle caret (markdown mode)", () => {
  const { container } = render(<StreamedAnswer streaming simulate={false} content="" />);
  const caret = container.querySelector("[data-hz-caret]");
  expect(caret).not.toBeNull();
  expect(caret!.className).toContain("hz-animate-caret");
});

test("stream tail sits on an inline span around the last text block, caret outside, none on code or tables", () => {
  const { container } = render(<StreamedAnswer streaming simulate={false} content={"First paragraph.\n\nLast **paragraph** here"} />);
  const tails = container.querySelectorAll(".hz-stream-tail");
  expect(tails).toHaveLength(1);
  expect(tails[0].tagName).toBe("SPAN");
  expect(tails[0].textContent).toBe("Last paragraph here");
  expect(tails[0].querySelector("[data-hz-caret]")).toBeNull();
  expect(tails[0].closest("p")!.querySelector("[data-hz-caret]")).not.toBeNull();
  const code = render(<Markdown streaming source={"```kotlin\nval x = 1\n```"} />);
  expect(code.container.querySelector(".hz-stream-tail")).toBeNull();
  const table = render(<Markdown streaming source={"| A |\n|---|\n| 1 |"} />);
  expect(table.container.querySelector(".hz-stream-tail")).toBeNull();
  const list = render(<Markdown streaming source={"- one\n- two"} />);
  expect(list.container.querySelectorAll(".hz-stream-tail")).toHaveLength(1);
  expect(list.container.querySelectorAll("li")[1].querySelector(".hz-stream-tail")).not.toBeNull();
});

test("ThoughtTrace reasoning tail is an inline span, caret outside; coding block has no tail", () => {
  const { container, rerender } = render(<ThoughtTrace simulate={false} variant="reasoning" reasoning="Thinking about rates" />);
  const tail = container.querySelector(".hz-stream-tail")!;
  expect(tail.tagName).toBe("SPAN");
  expect(tail.querySelector("[data-hz-caret]")).toBeNull();
  expect(container.querySelector("[data-hz-caret]")).not.toBeNull();
  rerender(<ThoughtTrace simulate={false} variant="coding" />);
  expect(container.querySelector(".hz-stream-tail")).toBeNull();
});

test("Markdown parse cost stays linear on pathological bracket input", () => {
  const src = Array.from({ length: 5000 }, () => "[[[[[[[[[[ text").join("\n");
  const t0 = performance.now();
  render(<Markdown source={src} />);
  expect(performance.now() - t0).toBeLessThan(200);
  const t1 = performance.now();
  render(<Markdown source={Array.from({ length: 5000 }, () => "[[[[[[[[[[ text").join("\n\n")} />);
  expect(performance.now() - t1).toBeLessThan(4000);
});

test("Markdown emphasis: triple, nested, and cells with pipes", () => {
  const { container } = render(<Markdown source={"***x*** and **a *b* c**\n\n| Expr | Note |\n|---|---|\n| `a|b` | pipe \\| escaped |"} />);
  const strongs = container.querySelectorAll("strong");
  expect(strongs[0].textContent).toBe("x");
  expect(strongs[0].querySelector("em")!.textContent).toBe("x");
  expect(strongs[1].textContent).toBe("a b c");
  expect(strongs[1].querySelector("em")!.textContent).toBe("b");
  const tds = container.querySelectorAll("td");
  expect(tds).toHaveLength(2);
  expect(tds[0].querySelector("code")!.textContent).toBe("a|b");
  expect(tds[1].textContent).toBe("pipe | escaped");
});

test("Markdown streaming hides a dangling opener until it closes", () => {
  const t = (s: string, streaming = true) => render(<Markdown streaming={streaming} source={s} />).container.querySelector("p")!.textContent;
  expect(t("so **bol")).toBe("so bol");
  expect(t("a *it")).toBe("a it");
  expect(t("run `co")).toBe("run co");
  expect(t("so **bol**")).toBe("so bol");
  expect(t("so **bol", false)).toBe("so **bol");
  const { container } = render(<Markdown streaming source="so **bold**" />);
  expect(container.querySelector("strong")!.textContent).toBe("bold");
});

test("useReducedMotion reads matchMedia on the first render", () => {
  const orig = window.matchMedia;
  window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} })) as any;
  const seen: boolean[] = [];
  function P() { seen.push(useReducedMotion()); return null; }
  render(<P />);
  window.matchMedia = orig;
  expect(seen[0]).toBe(true);
});

test("StreamedAnswer onDone fires once per completed content (content change mid-stream)", () => {
  vi.useFakeTimers();
  const onDone = vi.fn();
  const { rerender } = render(<StreamedAnswer simulate content={"A long first answer that will not finish before it is replaced."} onDone={onDone} />);
  act(() => vi.advanceTimersByTime(160));
  rerender(<StreamedAnswer simulate content="Short." onDone={onDone} />);
  act(() => vi.advanceTimersByTime(3000));
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Short.")).toBeTruthy();
  vi.useRealTimers();
});

test("StreamedAnswer onDone does not fire early when simulate flips on", () => {
  vi.useFakeTimers();
  const onDone = vi.fn();
  const { rerender } = render(<StreamedAnswer simulate={false} content="Refactor complete." onDone={onDone} />);
  rerender(<StreamedAnswer simulate content="Refactor complete." onDone={onDone} />);
  expect(onDone).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(2000));
  expect(onDone).toHaveBeenCalledTimes(1);
  vi.useRealTimers();
});

test("ThoughtTrace onSettled fires again after steps change; aria-controls only when the body exists; chips keyed by index", () => {
  vi.useFakeTimers();
  const onSettled = vi.fn();
  const mk = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `s${n}-${i}`, label: `Step ${n}-${i}`, status: "pending" as const }));
  const { rerender } = render(<ThoughtTrace simulate onSettled={onSettled} steps={mk(2)} />);
  act(() => vi.advanceTimersByTime(5000));
  expect(onSettled).toHaveBeenCalledTimes(1);
  rerender(<ThoughtTrace simulate onSettled={onSettled} steps={mk(3)} />);
  act(() => vi.advanceTimersByTime(6000));
  expect(onSettled).toHaveBeenCalledTimes(2);
  vi.useRealTimers();
  rerender(<ThoughtTrace simulate={false} collapsed steps={mk(1)} />);
  expect(screen.getByRole("button", { name: /thinking|thought/i }).hasAttribute("aria-controls")).toBe(false);
  rerender(<ThoughtTrace simulate={false} variant="search" sources={[{ title: "Same" }, { title: "Same" }]} elapsedMs={1000} />);
  expect(screen.getAllByText("Same")).toHaveLength(2);
});

test("ThoughtTrace steps have the left rail", () => {
  const { container } = render(<ThoughtTrace simulate={false} />);
  expect(container.querySelector("ol")!.className).toContain("border-l");
});

test("AgentStatus default detail only for thinking, acting and waiting; compact text is 13px", () => {
  for (const state of ["thinking", "acting", "waiting"] as const) {
    const { unmount } = render(<AgentStatus state={state} />);
    expect(screen.getByText("Editing InvoiceService.kt")).toBeTruthy();
    unmount();
  }
  for (const state of ["idle", "error", "done"] as const) {
    const { unmount } = render(<AgentStatus state={state} />);
    expect(screen.queryByText("Editing InvoiceService.kt")).toBeNull();
    unmount();
  }
  const { container } = render(<AgentStatus compact />);
  expect(container.firstElementChild!.className).toContain("text-hz-base");
});

test("SSR render under reduced motion reveals simulated content immediately", () => {
  const orig = window.matchMedia;
  window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} })) as any;
  const html = renderToStaticMarkup(<StreamedAnswer simulate content="Refactor complete." />);
  window.matchMedia = orig;
  expect(html).toContain("Refactor complete.");
  expect(html).not.toContain('aria-busy="true"');
});
