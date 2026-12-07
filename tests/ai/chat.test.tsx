import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { ChatMessage, ChatThread, HorizonProvider, ModelPicker, PromptComposer } from "../../src";
import { useState } from "react";
import type { Attachment } from "../../src";

// IconButton tooltips need the provider (R28).
const view = (ui: ReactElement) => render(<HorizonProvider>{ui}</HorizonProvider>);

test("ChatThread renders default conversation as a log", () => {
  view(<ChatThread />);
  const log = screen.getByRole("log");
  expect(log).toBeTruthy();
  expect(log.getAttribute("aria-relevant")).toBe("additions");
  expect(screen.getAllByText(/InvoiceService/).length).toBeGreaterThan(0);
});

test("ChatMessage error shows retry", async () => {
  const onRetry = vi.fn();
  view(<ChatMessage message={{ id: "1", role: "assistant", error: "Rate limited" }} onRetry={onRetry} />);
  await userEvent.click(screen.getByRole("button", { name: /retry/i }));
  expect(onRetry).toHaveBeenCalled();
});

test("PromptComposer submits on Enter with text and keeps Shift+Enter as newline", async () => {
  const onSubmit = vi.fn();
  view(<PromptComposer onSubmit={onSubmit} />);
  const box = screen.getByRole("textbox");
  await userEvent.type(box, "Add tests{Shift>}{Enter}{/Shift}please{Enter}");
  expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ text: "Add tests\nplease" }));
});

test("PromptComposer slash menu inserts a command", async () => {
  view(<PromptComposer />);
  const box = screen.getByRole("textbox");
  await userEvent.type(box, "/te");
  await userEvent.keyboard("{Enter}");
  expect((box as HTMLTextAreaElement).value).toBe("/test ");
});

test("PromptComposer busy shows Stop", async () => {
  const onStop = vi.fn();
  view(<PromptComposer busy onStop={onStop} />);
  await userEvent.click(screen.getByRole("button", { name: /stop/i }));
  expect(onStop).toHaveBeenCalled();
});

test("ModelPicker changes model", async () => {
  const onValueChange = vi.fn();
  view(<ModelPicker onValueChange={onValueChange} />);
  await userEvent.click(screen.getByRole("button", { name: /Apollo Deep/ }));
  await userEvent.click(await screen.findByRole("option", { name: /Apollo Fast/ }));
  expect(onValueChange).toHaveBeenCalledWith("apollo-fast", expect.objectContaining({ source: "user" }));
});

test("ModelPicker defaults to apollo-deep and marks it selected", async () => {
  view(<ModelPicker />);
  await userEvent.click(screen.getByRole("button", { name: /Apollo Deep/ }));
  const deep = await screen.findByRole("option", { name: /Apollo Deep/ });
  expect(deep.getAttribute("aria-selected")).toBe("true");
  expect(screen.getByRole("option", { name: /Apollo Fast/ }).getAttribute("aria-selected")).toBe("false");
});

test("ModelPicker arrow keys and Enter choose an option", async () => {
  const onValueChange = vi.fn();
  view(<ModelPicker onValueChange={onValueChange} defaultOpen />);
  // Open on first render, the list does not take focus by itself (a page load must not move focus): focus it first.
  const list = await screen.findByRole("listbox");
  act(() => list.focus());
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect(onValueChange).toHaveBeenCalledWith("apollo-balanced", expect.objectContaining({ source: "user" }));
});

test("ModelPicker renders its open list inside the given container", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  view(<ModelPicker defaultOpen container={host} />);
  const list = await screen.findByRole("listbox");
  expect(host.contains(list)).toBe(true);
  host.remove();
});

test("ChatMessage: user bubble, system pill and copy action", async () => {
  const onCopy = vi.fn();
  const { rerender } = view(<ChatMessage message={{ id: "u", role: "user", content: "Refactor InvoiceService", attachments: [{ id: "a", name: "InvoiceService.kt" }] }} />);
  expect(screen.getByText("Refactor InvoiceService")).toBeTruthy();
  expect(screen.getByText("InvoiceService.kt")).toBeTruthy();
  rerender(<HorizonProvider><ChatMessage message={{ id: "s", role: "system", content: "Session resumed" }} /></HorizonProvider>);
  expect(screen.getByText("Session resumed")).toBeTruthy();
  rerender(<HorizonProvider><ChatMessage onCopy={onCopy} message={{ id: "a", role: "assistant", content: "Done." }} /></HorizonProvider>);
  await userEvent.click(screen.getByRole("button", { name: /copy/i }));
  expect(onCopy).toHaveBeenCalledWith("Done.");
});

test("ChatMessage: streaming assistant message is aria-busy; tool calls render as a list", () => {
  const { container } = view(
    <ChatMessage message={{
      id: "a", role: "assistant", content: "Working on", streaming: true,
      toolCalls: [{ id: "t1", tool: "read_file", title: "Read RateTable.kt", status: "success" }, { id: "t2", tool: "bash", status: "running" }],
    }} />,
  );
  expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  expect(screen.getByText("Read RateTable.kt")).toBeTruthy();
  expect(screen.getAllByRole("listitem").length).toBeGreaterThanOrEqual(2);
});

function scrollMetrics(el: HTMLElement, m: { scrollHeight: number; clientHeight: number; scrollTop: number }) {
  Object.defineProperty(el, "scrollHeight", { configurable: true, value: m.scrollHeight });
  Object.defineProperty(el, "clientHeight", { configurable: true, value: m.clientHeight });
  el.scrollTop = m.scrollTop;
}

test("ChatThread shows Jump to latest after scrolling up and returns to the bottom on click", async () => {
  view(<ChatThread />);
  const log = screen.getByRole("region", { name: "Conversation" });
  expect(screen.queryByRole("button", { name: /jump to latest/i })).toBeNull();
  scrollMetrics(log, { scrollHeight: 2000, clientHeight: 500, scrollTop: 100 });
  fireEvent.scroll(log);
  const jump = await screen.findByRole("button", { name: /jump to latest/i });
  await userEvent.click(jump);
  expect(log.scrollTop).toBe(2000);
  scrollMetrics(log, { scrollHeight: 2000, clientHeight: 500, scrollTop: 1500 });
  fireEvent.scroll(log);
  expect(screen.queryByRole("button", { name: /jump to latest/i })).toBeNull();
});

test("ChatThread empty state offers suggested prompts", async () => {
  const onSuggestion = vi.fn();
  view(<ChatThread messages={[]} suggestions={["Explain the diff", "Add a test", "Find call sites", "Summarise the branch"]} onSuggestion={onSuggestion} />);
  const buttons = screen.getAllByRole("button");
  expect(buttons.length).toBe(4);
  await userEvent.click(buttons[0]);
  expect(onSuggestion).toHaveBeenCalledWith(expect.any(String));
});

test("ChatThread typing placeholder is an aria-busy assistant row", () => {
  const { container } = view(<ChatThread messages={[]} typing emptyState={<p>none</p>} />);
  expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
});

test("PromptComposer Send is disabled until there is text", async () => {
  view(<PromptComposer />);
  const send = screen.getByRole("button", { name: "Send" }) as HTMLButtonElement;
  expect(send.disabled).toBe(true);
  await userEvent.type(screen.getByRole("textbox"), "hi");
  expect(send.disabled).toBe(false);
});

test("PromptComposer does not submit while busy", async () => {
  const onSubmit = vi.fn();
  view(<PromptComposer busy onSubmit={onSubmit} defaultValue="queued" />);
  await userEvent.type(screen.getByRole("textbox"), "{Enter}");
  expect(onSubmit).not.toHaveBeenCalled();
});

test("PromptComposer slash popover is a listbox wired by activedescendant and owns Escape", async () => {
  view(<PromptComposer />);
  const box = screen.getByRole("textbox") as HTMLTextAreaElement;
  expect(box.hasAttribute("data-hz-owns-escape")).toBe(false);
  await userEvent.type(box, "/");
  const list = await screen.findByRole("listbox");
  expect(screen.getAllByRole("option").length).toBe(5);
  expect(box.getAttribute("aria-controls")).toBe(list.id);
  const active = box.getAttribute("aria-activedescendant");
  expect(document.getElementById(active!)?.getAttribute("aria-selected")).toBe("true");
  expect(box.hasAttribute("data-hz-owns-escape")).toBe(true);
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(box.hasAttribute("data-hz-owns-escape")).toBe(false);
  expect(box.value).toBe("/");
});

test("PromptComposer only opens the slash menu at line start", async () => {
  view(<PromptComposer />);
  await userEvent.type(screen.getByRole("textbox"), "path a/b");
  expect(screen.queryByRole("listbox")).toBeNull();
});

test("PromptComposer mention inserts a token and adds an attachment chip", async () => {
  const onAttachmentsChange = vi.fn();
  view(<PromptComposer onAttachmentsChange={onAttachmentsChange} />);
  const box = screen.getByRole("textbox") as HTMLTextAreaElement;
  await userEvent.type(box, "see @Inv");
  expect((await screen.findAllByRole("option")).length).toBeGreaterThan(0);
  await userEvent.keyboard("{Enter}");
  expect(box.value).toBe("see @InvoiceService.kt ");
  expect(onAttachmentsChange).toHaveBeenCalledWith([expect.objectContaining({ name: "InvoiceService.kt" })], expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("button", { name: "Remove InvoiceService.kt" })).toBeTruthy();
});

test("PromptComposer attachments show tokens and can be removed; submit sends them and the model", async () => {
  const onSubmit = vi.fn();
  view(<PromptComposer onSubmit={onSubmit} defaultValue="go" model="apollo-deep" attachments={[{ id: "1", name: "RateTable.kt", tokens: 1200 }]} />);
  expect(screen.getByText("RateTable.kt")).toBeTruthy();
  expect(screen.getByText(/1\.2k/)).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Send" }));
  expect(onSubmit).toHaveBeenCalledWith({ text: "go", attachments: [expect.objectContaining({ id: "1" })], model: "apollo-deep" });
});

test("PromptComposer remove button reports the remaining attachments", async () => {
  const onAttachmentsChange = vi.fn();
  view(<PromptComposer onAttachmentsChange={onAttachmentsChange} attachments={[{ id: "1", name: "RateTable.kt" }, { id: "2", name: "build.config" }]} />);
  await userEvent.click(screen.getByRole("button", { name: "Remove RateTable.kt" }));
  expect(onAttachmentsChange).toHaveBeenCalledWith([expect.objectContaining({ id: "2" })], expect.objectContaining({ source: "user" }));
});

test("PromptComposer clears the text after submit when uncontrolled", async () => {
  view(<PromptComposer />);
  const box = screen.getByRole("textbox") as HTMLTextAreaElement;
  await userEvent.type(box, "hello{Enter}");
  expect(box.value).toBe("");
});

// ---- review round 1 ----

test("IME composition keys do not drive an open popover", () => {
  const onSubmit = vi.fn();
  view(<PromptComposer onSubmit={onSubmit} defaultValue="/" />);
  const box = screen.getByRole("textbox") as HTMLTextAreaElement;
  expect(screen.getByRole("listbox")).toBeTruthy();
  fireEvent.keyDown(box, { key: "Enter", isComposing: true });
  fireEvent.keyDown(box, { key: "Tab", keyCode: 229 });
  fireEvent.keyDown(box, { key: "ArrowDown", isComposing: true });
  expect(box.value).toBe("/");
  expect(onSubmit).not.toHaveBeenCalled();
});

function Controlled({ initial }: { initial: Attachment[] }) {
  const [a, setA] = useState(initial);
  return <PromptComposer attachments={a} onAttachmentsChange={setA} />;
}

test("removing a chip moves focus to the next remove button, then the previous, then the textbox", async () => {
  view(<Controlled initial={[{ id: "1", name: "A.kt" }, { id: "2", name: "B.kt" }, { id: "3", name: "C.kt" }]} />);
  await userEvent.click(screen.getByRole("button", { name: "Remove A.kt" }));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove B.kt" }));
  await userEvent.click(screen.getByRole("button", { name: "Remove C.kt" }));
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Remove B.kt" }));
  await userEvent.click(screen.getByRole("button", { name: "Remove B.kt" }));
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
});

test("busy pulse sits on an overlay, so the tray keeps its shadow and AI glow", () => {
  const { container } = view(<PromptComposer busy />);
  const pulse = container.querySelector(".hz-animate-ring-pulse") as HTMLElement;
  expect(pulse).not.toBeNull();
  expect(pulse.getAttribute("aria-hidden")).toBe("true");
  expect(pulse.children.length).toBe(0);
  const tray = pulse.parentElement as HTMLElement;
  expect(tray.className).toContain("shadow-hz-ai-glow");
  expect(tray.className).not.toContain("hz-animate-ring-pulse");
});

test("Jump to latest does not reappear while the smooth scroll is in flight", async () => {
  view(<ChatThread />);
  const log = screen.getByRole("region", { name: "Conversation" });
  (log as any).scrollTo = vi.fn();
  scrollMetrics(log, { scrollHeight: 2000, clientHeight: 500, scrollTop: 100 });
  fireEvent.scroll(log);
  await userEvent.click(await screen.findByRole("button", { name: /jump to latest/i }));
  expect((log as any).scrollTo).toHaveBeenCalled();
  scrollMetrics(log, { scrollHeight: 2000, clientHeight: 500, scrollTop: 600 });
  fireEvent.scroll(log);
  expect(screen.queryByRole("button", { name: /jump to latest/i })).toBeNull();
  scrollMetrics(log, { scrollHeight: 2000, clientHeight: 500, scrollTop: 1500 });
  fireEvent.scroll(log);
  scrollMetrics(log, { scrollHeight: 2000, clientHeight: 500, scrollTop: 200 });
  fireEvent.scroll(log);
  expect(screen.getByRole("button", { name: /jump to latest/i })).toBeTruthy();
});

test("textarea declares aria-haspopup statically", () => {
  view(<PromptComposer />);
  expect(screen.getByRole("textbox").getAttribute("aria-haspopup")).toBe("listbox");
});

test("ChatMessage shows Retry only when onRetry is given; avatar is hidden from AT", () => {
  const { container, rerender } = view(<ChatMessage message={{ id: "1", role: "assistant", content: "Done." }} />);
  expect(screen.queryByRole("button", { name: /retry/i })).toBeNull();
  expect(screen.queryByRole("img", { name: "Apollo" })).toBeNull();
  expect(container.querySelector('[aria-hidden="true"] [role="img"]')).not.toBeNull();
  rerender(<HorizonProvider><ChatMessage message={{ id: "1", role: "assistant", error: "x" }} /></HorizonProvider>);
  expect(screen.queryByRole("button", { name: /retry/i })).toBeNull();
  rerender(<HorizonProvider><ChatMessage onRetry={() => {}} message={{ id: "1", role: "assistant", content: "Done." }} /></HorizonProvider>);
  expect(screen.getByRole("button", { name: /retry/i })).toBeTruthy();
});

test("ChatThread empty-state mark is neutral, not the AI gradient", () => {
  const { container } = view(<ChatThread messages={[]} />);
  expect(container.querySelector(".bg-hz-ai")).toBeNull();
});
