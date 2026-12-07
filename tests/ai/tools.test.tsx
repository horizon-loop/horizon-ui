import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { DEMO_SESSIONS } from "../../src/components/ai/fixtures";
import type { ReactElement } from "react";
import { ChatMessage, HorizonProvider, PermissionPrompt, PlanChecklist, PromptComposer, SessionList, ToolRun, ToolRunGroup } from "../../src";

// IconButton tooltips need the provider (R28).
const view = (ui: ReactElement) => render(<HorizonProvider>{ui}</HorizonProvider>);

test("ToolRun expands to show args and result", async () => {
  render(<ToolRun call={{ id: "1", tool: "read_file", title: "Read RateTable.kt", status: "success", args: { path: "src/RateTable.kt" }, result: "class RateTable" }} />);
  await userEvent.click(screen.getByRole("button", { name: /Read RateTable.kt/ }));
  expect(screen.getByText("src/RateTable.kt")).toBeTruthy();
  expect(screen.getByText("class RateTable")).toBeTruthy();
});

test("ToolRun is controllable and names its status for assistive tech", async () => {
  const onOpenChange = vi.fn();
  render(<ToolRun open={false} onOpenChange={onOpenChange} call={{ id: "1", tool: "bash", title: "Run tests", status: "error", error: "exit 1", durationMs: 1200 }} />);
  const trigger = screen.getByRole("button", { name: /Run tests/ });
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(trigger.textContent).toMatch(/Failed/);
  await userEvent.click(trigger);
  expect(onOpenChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: "user" }));
  expect(screen.queryByText("exit 1")).toBeNull();
});

test("ToolRun shows the error and a diff result", async () => {
  render(<ToolRun defaultOpen call={{ id: "1", tool: "edit_file", status: "error", error: "Patch did not apply", result: "-old\n+new", resultKind: "diff" }} />);
  expect(screen.getByText("Patch did not apply")).toBeTruthy();
  expect(screen.getByText("+new")).toBeTruthy();
});

test("ToolRunGroup summarises count and expands the list", async () => {
  render(<ToolRunGroup calls={[{ id: "a", tool: "bash", status: "success" }, { id: "b", tool: "search", status: "success" }]} />);
  expect(screen.getByText(/2 tools/)).toBeTruthy();
  expect(screen.queryByRole("list")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: /2 tools/ }));
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

test("ToolRunGroup stays open while a call is running", () => {
  render(<ToolRunGroup calls={[{ id: "a", tool: "bash", status: "success" }, { id: "b", tool: "search", status: "running" }]} />);
  expect(screen.getByText(/2 tools/)).toBeTruthy();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

test("ChatMessage renders its tool calls through ToolRunGroup", () => {
  view(<ChatMessage message={{ id: "a", role: "assistant", content: "Ok", toolCalls: [{ id: "t1", tool: "read_file", title: "Read RateTable.kt", status: "success" }] }} />);
  expect(screen.getByText(/1 tool/)).toBeTruthy();
});

test("PlanChecklist shows progress", () => {
  render(<PlanChecklist items={[{ id: "1", label: "A", status: "done" }, { id: "2", label: "B", status: "active" }, { id: "3", label: "C", status: "pending" }]} />);
  expect(screen.getByText("1 of 3")).toBeTruthy();
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("1");
});

test("PlanChecklist names each status and reports toggles", async () => {
  const onToggle = vi.fn();
  render(<PlanChecklist onToggle={onToggle} items={[{ id: "1", label: "Extract RateTable", status: "done", children: [{ id: "1a", label: "Move the map", status: "skipped" }] }, { id: "2", label: "Run tests", status: "failed", detail: "1 failing" }]} />);
  expect(screen.getByText("Extract RateTable").parentElement!.textContent).toMatch(/Done/);
  expect(screen.getByText("Run tests").parentElement!.textContent).toMatch(/Failed/);
  await userEvent.click(screen.getByRole("button", { name: /Run tests/ }));
  expect(onToggle).toHaveBeenCalledWith("2");
  expect(screen.getByText("Move the map")).toBeTruthy();
});

test("PlanChecklist capsules render a pill per item", () => {
  render(<PlanChecklist variant="capsules" />);
  expect(screen.getAllByRole("listitem").length).toBe(5);
});

test("PermissionPrompt decisions", async () => {
  const onDecision = vi.fn();
  render(<PermissionPrompt onDecision={onDecision} />);
  expect(screen.getByText("./build test --only InvoiceServiceTest")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: /Allow once/ }));
  expect(onDecision).toHaveBeenCalledWith("allow-once", undefined);
  expect(screen.getByRole("status").textContent).toBe("Allowed once");
});

test("PermissionPrompt deny with note", async () => {
  const onDecision = vi.fn();
  render(<PermissionPrompt onDecision={onDecision} />);
  await userEvent.click(screen.getByRole("button", { name: /^Deny/ }));
  await userEvent.type(screen.getByRole("textbox"), "Run only unit tests{Enter}");
  expect(onDecision).toHaveBeenCalledWith("deny", "Run only unit tests");
  expect(screen.getByRole("status").textContent).toMatch(/Denied/);
});

test("PermissionPrompt focuses the note when Deny opens it, not when it starts open", async () => {
  const { unmount } = render(<PermissionPrompt defaultNoteOpen />);
  expect(screen.getByRole("textbox")).toBeTruthy();
  expect(document.activeElement).toBe(document.body);
  unmount();
  render(<PermissionPrompt />);
  await userEvent.click(screen.getByRole("button", { name: /^Deny/ }));
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
});

test("PermissionPrompt keys work only inside the pending prompt and it owns Escape", async () => {
  const onDecision = vi.fn();
  render(<><button>outside</button><PermissionPrompt onDecision={onDecision} /></>);
  const group = screen.getByRole("group");
  expect(group.hasAttribute("data-hz-owns-escape")).toBe(true);
  expect(group.getAttribute("aria-keyshortcuts")).toBe("Escape Enter Meta+Enter Control+Enter");
  fireEvent.keyDown(screen.getByRole("button", { name: "outside" }), { key: "Enter", metaKey: true });
  expect(onDecision).not.toHaveBeenCalled();
  fireEvent.keyDown(group, { key: "Enter", metaKey: true });
  expect(onDecision).toHaveBeenCalledWith("allow-always", undefined);
});

test("PermissionPrompt Enter allows once and Escape starts a denial", () => {
  const onDecision = vi.fn();
  const { unmount } = render(<PermissionPrompt onDecision={onDecision} />);
  fireEvent.keyDown(screen.getByRole("group"), { key: "Enter" });
  expect(onDecision).toHaveBeenCalledWith("allow-once", undefined);
  unmount();
  render(<PermissionPrompt onDecision={onDecision} />);
  fireEvent.keyDown(screen.getByRole("group"), { key: "Escape" });
  expect(screen.getByRole("textbox")).toBeTruthy();
});

test("PermissionPrompt shows a controlled decision as a receipt and stops owning keys", () => {
  const onDecision = vi.fn();
  render(<PermissionPrompt decided="deny" decidedNote="Run unit tests only" onDecision={onDecision} />);
  expect(screen.getByText("Run unit tests only")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Allow once/ })).toBeNull();
  expect(screen.getByRole("group").hasAttribute("data-hz-owns-escape")).toBe(false);
});

test("SessionList selects a session", async () => {
  const onValueChange = vi.fn();
  view(<SessionList sessions={[{ id: "s1", title: "Fix flaky test", status: "done", updated: "2m" }]} onValueChange={onValueChange} />);
  await userEvent.click(screen.getByText("Fix flaky test"));
  expect(onValueChange).toHaveBeenCalledWith("s1");
});

test("SessionList is a roving listbox with status text and a New button", async () => {
  const onNew = vi.fn();
  view(<SessionList onNew={onNew} />);
  expect(screen.getAllByRole("option")).toHaveLength(6);
  expect(screen.getAllByRole("option").filter((o) => o.tabIndex === 0)).toHaveLength(1);
  expect(screen.getByText("Waiting for you")).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "New session" }));
  expect(onNew).toHaveBeenCalled();
});

test("SessionList moves with arrow keys and controls its value", async () => {
  function Host() {
    const [v, setV] = useState("s2");
    return <SessionList sessions={DEMO_SESSIONS} value={v} onValueChange={setV} />;
  }
  view(<Host />);
  const opts = () => screen.getAllByRole("option");
  expect(opts().find((o) => o.getAttribute("aria-selected") === "true")).toBeTruthy();
  opts()[0].focus();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect(opts()[1].getAttribute("aria-selected")).toBe("true");
});

// Review round 1
test("Meta+Enter in the open denial note submits the denial with the note", async () => {
  const onDecision = vi.fn();
  render(<PermissionPrompt onDecision={onDecision} />);
  await userEvent.click(screen.getByRole("button", { name: /^Deny/ }));
  await userEvent.type(screen.getByRole("textbox"), "Unit tests only");
  await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
  expect(onDecision).toHaveBeenCalledTimes(1);
  expect(onDecision).toHaveBeenCalledWith("deny", "Unit tests only");
});

test("focus moves to the prompt after a decision made from inside it", async () => {
  render(<PermissionPrompt />);
  await userEvent.click(screen.getByRole("button", { name: /Allow once/ }));
  const group = screen.getByRole("group");
  expect(group.tabIndex).toBe(-1);
  expect(document.activeElement).toBe(group);
});

test("PermissionPrompt advertises both Meta and Control Enter", () => {
  render(<PermissionPrompt />);
  expect(screen.getByRole("group").getAttribute("aria-keyshortcuts")).toBe("Escape Enter Meta+Enter Control+Enter");
});

test("PermissionPrompt hints are keycaps and the pending tray uses the AI ring", () => {
  const { container } = render(<PermissionPrompt />);
  expect(container.querySelectorAll("kbd").length).toBe(3);
  expect(screen.getByRole("group").className).toContain("hz-ai-ring");
  expect(screen.getByRole("group").className).not.toContain("border-hz-ai");
});

test("ToolRun error text is not an alert", () => {
  render(<ToolRun defaultOpen call={{ id: "1", tool: "bash", status: "error", error: "exit 1" }} />);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByText("exit 1")).toBeTruthy();
});

test("SessionList counts use readable tone colours; waiting rows carry a warning badge", () => {
  const { container } = view(<SessionList sessions={[{ id: "w", title: "Approve edit", status: "waiting", updated: "1m", changes: { added: 3, removed: 1 } }, { id: "d", title: "Done one", status: "done", updated: "1h" }]} />);
  expect(container.querySelector(".text-hz-success-fg")?.textContent).toBe("+3");
  expect(container.querySelector(".text-hz-danger-fg")?.textContent).toBe("−1");
  expect(container.querySelector(".text-hz-vcs-added")).toBeNull();
  expect(container.querySelectorAll("[data-waiting-badge]")).toHaveLength(1);
});

test("PromptComposer focus and busy trays use the AI ring and keep the tray gradient", () => {
  const { container } = view(<PromptComposer busy />);
  const tray = container.querySelector(".hz-tray") as HTMLElement;
  expect(tray.className).toContain("hz-ai-ring");
  expect(tray.className).not.toContain("border-hz-ai");
});
