import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { DEMO_INSIGHTS } from "../../src/components/ai/fixtures";
import type { ReactElement } from "react";
import {
  AgentStatus, ChatMessage, ChatThread, Combobox, ContextTray, HorizonProvider, InsightCarousel, ParameterPanel, PermissionPrompt,
  PlanChecklist, PromptComposer, SessionList, ThoughtTrace, TokenUsage, WorkflowGraph,
} from "../../src";

const view = (ui: ReactElement) => render(<HorizonProvider>{ui}</HorizonProvider>);

/* ---- 1. gradient only for live AI activity (R93) ---- */

test("PlanChecklist: a finished plan has no ai fill or shimmer; an active item brings both back", () => {
  const { container, rerender } = render(<PlanChecklist items={[{ id: "a", label: "A", status: "done" }, { id: "b", label: "B", status: "skipped" }]} />);
  expect(container.innerHTML).not.toContain("hz-animate-shimmer");
  expect(container.innerHTML).not.toContain("hz-ai-shimmer");
  const bar = screen.getByRole("progressbar");
  expect(bar.getAttribute("aria-valuenow")).toBe("2"); // done + skipped are resolved
  rerender(<PlanChecklist items={[{ id: "a", label: "A", status: "done" }, { id: "b", label: "B", status: "active" }]} />);
  expect(container.innerHTML).toContain("hz-animate-shimmer");
});

test("ParameterPanel sliders carry no ai range class", () => {
  const { container } = render(<ParameterPanel />);
  expect(container.innerHTML).not.toContain("bg-hz-ai");
});

test("TokenUsage sparkline is not the ai gradient", () => {
  const { container } = render(<TokenUsage />);
  expect(container.innerHTML).not.toContain("--color-hz-ai");
});

/* ---- 2. assistantName (R94) ---- */

test("ChatMessage uses assistantName for header, avatar and error text", () => {
  view(<ChatMessage assistantName="Nova" message={{ id: "1", role: "assistant", content: "Hi", error: "Boom" }} />);
  expect(screen.getByText("Nova")).toBeTruthy();
  expect(screen.getByText("Nova could not finish")).toBeTruthy();
  expect(screen.queryByText(/Apollo/)).toBeNull();
});

test("ChatThread passes assistantName to messages and the empty state", () => {
  const { rerender } = view(<ChatThread assistantName="Nova" messages={[{ id: "1", role: "assistant", content: "Hi" }]} />);
  expect(screen.getByText("Nova")).toBeTruthy();
  rerender(<HorizonProvider><ChatThread assistantName="Nova" messages={[]} /></HorizonProvider>);
  expect(screen.getByText("Ask Nova")).toBeTruthy();
});

test("PromptComposer uses assistantName for label, placeholder and working text", () => {
  view(<PromptComposer assistantName="Nova" busy />);
  expect(screen.getByRole("textbox", { name: "Message Nova" })).toBeTruthy();
  expect(screen.getByText("Nova is working…")).toBeTruthy();
  expect(screen.getByText("Nova is working", { selector: "[role=status]" })).toBeTruthy();
  expect(screen.getByRole("textbox").getAttribute("placeholder")).toBe("Ask Nova to change code, explain, or run a task…");
});

test("PermissionPrompt uses assistantName for the note label and title", async () => {
  view(<PermissionPrompt assistantName="Nova" defaultNoteOpen />);
  expect(screen.getByRole("textbox", { name: "Tell Nova what to do instead" })).toBeTruthy();
  expect(screen.getByRole("group", { name: "Nova wants to run a command" })).toBeTruthy();
});

/* ---- 3. chat idle caret ---- */

test("A streaming assistant message with no content yet shows the idle blinking caret", () => {
  view(<ChatMessage message={{ id: "1", role: "assistant", streaming: true, content: "" }} />);
  const caret = document.querySelector("[data-hz-caret]");
  expect(caret).not.toBeNull();
  expect(caret!.className).toContain("hz-animate-caret");
});

/* ---- 4. pinned tray neutral ---- */

test("ContextTray pinned pin is neutral, not accent", () => {
  const { container } = render(<ContextTray items={[{ id: "a", label: "A.kt", kind: "file", pinned: true }]} />);
  const pin = screen.getByRole("button", { name: "Pin A.kt" });
  expect(pin.className).toContain("text-hz-fg");
  expect(pin.className).not.toContain("accent");
  expect(container.innerHTML).not.toContain("text-hz-accent-fg");
});

/* ---- 5. status vocabulary (R95) ---- */

test("AgentStatus and SessionList share one agent-state vocabulary", () => {
  const labels = { idle: "Idle", thinking: "Thinking", acting: "Working", waiting: "Waiting for you", error: "Error", done: "Done" } as const;
  for (const [state, text] of Object.entries(labels)) {
    const { unmount } = render(<AgentStatus state={state as keyof typeof labels} />);
    expect(screen.getByRole("status").textContent).toBe(text);
    unmount();
    const sessions = view(<SessionList sessions={[{ id: "s", title: "T", status: state as keyof typeof labels, updated: "1m" }]} />);
    expect(sessions.container.querySelector(".sr-only")!.textContent).toBe(text);
    sessions.unmount();
  }
});

test("WorkflowGraph idle node reads Not started", () => {
  render(<WorkflowGraph nodes={[{ id: "a", label: "Start", status: "idle" }]} edges={[]} />);
  expect(document.body.textContent).toContain("Not started");
});

/* ---- 6. dedup ---- */

test("AttachmentChip formats tokens with the shared formatter", () => {
  view(<ChatMessage message={{ id: "u", role: "user", attachments: [{ id: "a", name: "big.log", tokens: 1_240_000 }] }} />);
  expect(screen.getByText("1.24M")).toBeTruthy();
});

test("Source chips render safe links as anchors and unsafe ones as plain spans in answers and traces", () => {
  const sources = [{ title: "Good", url: "https://example.com/a" }, { title: "Bad", url: "javascript:alert(1)" }];
  view(<ThoughtTrace simulate={false} variant="search" sources={sources} elapsedMs={1000} />);
  expect(screen.getByText("Good").closest("a")!.getAttribute("rel")).toBe("noopener noreferrer");
  expect(screen.getByText("Bad").closest("a")).toBeNull();
});

/* ---- promoted minors ---- */

function Host() {
  const [page, setPage] = useState(0);
  return (
    <div>
      <button type="button" onClick={() => setPage(2)}>host jump</button>
      <InsightCarousel insights={DEMO_INSIGHTS} pageSize={2} page={page} onPageChange={setPage} />
    </div>
  );
}

test("InsightCarousel: a host page change after focus has left does not steal focus", async () => {
  render(<Host />);
  await userEvent.click(screen.getByRole("button", { name: /next page/i }));
  (document.activeElement as HTMLElement).blur();
  fireEvent.click(screen.getByRole("button", { name: "host jump" }));
  expect((screen.getByRole("button", { name: /next page/i }) as HTMLButtonElement).disabled).toBe(true);
  expect(document.activeElement).toBe(document.body);
});

test("InsightCarousel still refocuses the current dot when the pressed button disables", async () => {
  render(<InsightCarousel pageSize={4} />);
  await userEvent.click(screen.getByRole("button", { name: /next page/i }));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Go to page 2" }));
});

test("ThoughtTrace restarts its climb when same-length steps are replaced", () => {
  vi.useFakeTimers();
  try {
  const mk = (p: string) => [{ id: `${p}1`, label: `${p} one`, status: "pending" as const }, { id: `${p}2`, label: `${p} two`, status: "pending" as const }];
  const { rerender, container } = render(<ThoughtTrace simulate steps={mk("a")} />);
  act(() => vi.advanceTimersByTime(5000));
  expect(container.querySelectorAll("li")).toHaveLength(2);
  rerender(<ThoughtTrace simulate steps={mk("b")} />);
  expect(container.querySelectorAll("li")).toHaveLength(1);
  } finally { vi.useRealTimers(); }
});

test("ThoughtTrace reasoning shows the idle caret until text arrives", () => {
  const { container, rerender } = render(<ThoughtTrace simulate={false} variant="reasoning" reasoning="" />);
  expect(container.querySelector("[data-hz-caret]")!.className).toContain("hz-animate-caret");
  rerender(<ThoughtTrace simulate={false} variant="reasoning" reasoning="Hmm" />);
  expect(container.querySelector("[data-hz-caret]")!.className).not.toContain("hz-animate-caret");
});

test("Popover lists are named: composer and combobox", async () => {
  view(<PromptComposer />);
  await userEvent.type(screen.getByRole("textbox"), "/");
  const list = await screen.findByRole("listbox");
  expect(list.closest("[role=dialog]")!.getAttribute("aria-label")).toBe("Commands");
});

test("Combobox popover dialog is named from the combobox label, else Suggestions", async () => {
  const opts = [{ value: "main", label: "main" }];
  const { unmount } = render(<Combobox options={opts} aria-label="Branch" />);
  await userEvent.type(screen.getByRole("combobox"), "m");
  expect((await screen.findByRole("listbox")).closest("[role=dialog]")!.getAttribute("aria-label")).toBe("Branch");
  unmount();
  render(<Combobox options={opts} />);
  await userEvent.type(screen.getByRole("combobox"), "m");
  expect((await screen.findByRole("listbox")).closest("[role=dialog]")!.getAttribute("aria-label")).toBe("Suggestions");
});

test("AgentLiveView ring is live for thinking too", async () => {
  const { AgentLiveView } = await import("../../src");
  const { container } = render(<AgentLiveView state="thinking" />);
  expect(container.firstElementChild!.className).toContain("hz-ai-ring");
});

/* ---- R96 ---- */

test("PermissionPrompt at high risk renders Always allow as secondary", () => {
  const cls = (name: RegExp) => screen.getByRole("button", { name }).className;
  const { rerender } = render(<PermissionPrompt action={{ tool: "bash", summary: "rm", risk: "high" }} />);
  const highAlways = cls(/Always allow/);
  expect(highAlways).toBe(cls(/Allow once/));
  rerender(<PermissionPrompt action={{ tool: "bash", summary: "ls", risk: "medium" }} />);
  expect(cls(/Always allow/)).not.toBe(highAlways);
  expect(cls(/Always allow/)).toContain("bg-hz-accent-fill");
});

test("a streaming chat message with undefined content shows only the idle caret, never the demo answer", () => {
  const { container } = render(<HorizonProvider><ChatMessage message={{ id: "x", role: "assistant", streaming: true }} /></HorizonProvider>);
  expect(container.textContent).not.toMatch(/RateTable/);
  expect(container.querySelector("[data-hz-caret]")?.className).toContain("hz-animate-caret");
});

test("ChatThread typing placeholder does not render the demo answer", () => {
  const { container } = render(<HorizonProvider><ChatThread messages={[{ id: "u", role: "user", content: "Hi" }]} typing /></HorizonProvider>);
  expect(container.textContent).not.toMatch(/moved the rate handling/);
});
