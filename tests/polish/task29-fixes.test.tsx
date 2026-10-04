import { render, screen } from "@testing-library/react";
import {
  Badge, ChatMessage, ChatThread, DeltaPill, Divider, DiffReview, HorizonProvider, Icons, ModelPicker, ParameterPanel, PermissionPrompt, PromptComposer,
  StatusBarItem, Switch, WorkflowGraph,
} from "../../src";
import { TONE_FG } from "../../src/lib/tone";
import { Highlight } from "../../src/components/foundations/Highlight";
import type { DiffFile } from "../../src";

const wrap = (ui: React.ReactElement) => render(<HorizonProvider>{ui}</HorizonProvider>);

test("ChatThread footer renders inside the scroller, after and outside the log", () => {
  wrap(<ChatThread messages={[{ id: "u", role: "user", content: "Hi" }]} footer={<button>Review changes</button>} />);
  const scroller = screen.getByRole("region", { name: "Conversation" });
  const log = screen.getByRole("log");
  const footer = screen.getByRole("button", { name: "Review changes" });
  expect(scroller.contains(footer)).toBe(true);
  expect(log.contains(footer)).toBe(false);
  expect(log.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test("PermissionPrompt title wraps and the risk badge keeps its size", () => {
  wrap(<PermissionPrompt action={{ tool: "bash", summary: "Run the tests", risk: "medium" }} title="Apollo wants to run a command that is long enough to wrap" />);
  const title = screen.getByRole("heading", { level: 3 });
  expect(title.className).not.toContain("truncate");
  expect(title.className).toContain("text-balance");
  expect(title.className).toContain("min-w-0");
  const badge = screen.getByText("Medium risk");
  expect(badge.className).toContain("shrink-0");
  expect(badge.className).toContain("self-start");
});

test("AI tone text is ink and the hue lives on the icon (R100)", () => {
  expect(TONE_FG.ai).toBe("text-hz-fg");
  const { container } = wrap(<><StatusBarItem tone="ai" icon={<Icons.Sparkles />}>Apollo</StatusBarItem><Badge tone="ai" variant="outline" icon={<Icons.Sparkles />}>AI</Badge><DeltaPill tone="ai" delta={3} /></>);
  const item = screen.getByText("Apollo");
  expect(item.className).toContain("text-hz-fg");
  expect(item.className).not.toContain("text-hz-ai-2");
  expect(item.querySelector("svg")!.parentElement!.className).toContain("text-hz-ai-2");
  expect(screen.getByText("AI").className).toContain("text-hz-fg");
  expect(screen.getByText("AI").querySelector("svg")!.parentElement!.className).toContain("text-hz-ai-2");
  expect(container.querySelector("svg.text-hz-ai-2")).toBeTruthy(); // DeltaPill arrow
});

test("Switch off track has the hairline ring, on track does not", () => {
  wrap(<><Switch aria-label="off" /><Switch aria-label="on" defaultChecked /></>);
  expect(screen.getByRole("switch", { name: "off" }).className).toContain("ring-hz-line-strong");
  expect(screen.getByRole("switch", { name: "on" }).className).not.toContain("ring-hz-line-strong");
});

test("user chat bubble uses the hover-2 surface", () => {
  wrap(<ChatMessage message={{ id: "u", role: "user", content: "Hello there" }} />);
  expect(screen.getByText("Hello there").className).toContain("bg-hz-hover-2");
});

test("ModelPicker trigger does not stretch", () => {
  wrap(<ModelPicker />);
  expect(screen.getByRole("button", { name: /Apollo/ }).className).toContain("self-start");
});

test("ParameterPanel gives every slider the same value column", () => {
  const { container } = wrap(<ParameterPanel />);
  const readouts = [...container.querySelectorAll("span.font-hz-mono.text-right")];
  expect(readouts.length).toBeGreaterThan(1);
  for (const r of readouts) expect(r.className).toContain("w-20");
});

const hunkFile = (diff: "remove" | "add"): DiffFile => ({
  path: "a.kt", added: 1, removed: 1,
  hunks: [{ id: "h", header: "@@ -1,2 +1,2 @@", lines: [
    { tokens: [{ text: "    " }, { text: "val", kind: "keyword" }, { text: " x = 1" }], diff },
  ] }],
});

test("DiffReview strikes removed text but not its indentation (unified and split)", () => {
  for (const view of ["unified", "split"] as const) {
    const { container, unmount } = wrap(<DiffReview files={[hunkFile("remove")]} view={view} />);
    const struck = [...container.querySelectorAll("[data-struck]")];
    expect(struck.length, view).toBeGreaterThan(0);
    const text = struck.map((s) => s.textContent).join("");
    expect(text, view).toBe("val x = 1");
    unmount();
  }
  const { container } = wrap(<DiffReview files={[hunkFile("add")]} />);
  expect(container.querySelector("[data-struck]")).toBeNull();
});

test("WorkflowGraph shows edge fades only while it scrolls sideways", () => {
  const sw = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth");
  const cw = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth");
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => 1000 });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 500 });
  try {
    wrap(<WorkflowGraph />);
    const root = screen.getByRole("group", { name: "Workflow" });
    expect(root.style.getPropertyValue("--hz-fade-r")).toBe("24px");
    expect(root.style.getPropertyValue("--hz-fade-l")).toBe("0px");
  } finally {
    if (sw) Object.defineProperty(HTMLElement.prototype, "scrollWidth", sw); else delete (HTMLElement.prototype as any).scrollWidth;
    if (cw) Object.defineProperty(HTMLElement.prototype, "clientWidth", cw); else delete (HTMLElement.prototype as any).clientWidth;
  }
  wrap(<WorkflowGraph />);
  const flat = screen.getAllByRole("group", { name: "Workflow" }).at(-1)!;
  expect(flat.style.getPropertyValue("--hz-fade-r")).toBe("0px");
});

test("PromptComposer hides the key hint in a narrow tray instead of truncating it", () => {
  wrap(<PromptComposer />);
  const hint = screen.getByText(/↵ send/);
  expect(hint.className).toContain("@max-[26rem]:hidden");
  expect(hint.className).toContain("truncate");
});

test("Divider dashed variant", () => {
  wrap(<><Divider variant="dashed" className="a" /><Divider className="b" /></>);
  const [dashed, solid] = screen.getAllByRole("separator");
  expect(dashed.className).toContain("border-dashed");
  expect(solid.className).toContain("bg-hz-line");
});

test("match underline sits inside a tight line box", () => {
  const { container } = render(<Highlight text="Models" ranges={[[0, 2]]} />);
  expect(container.querySelector("span")!.className).toContain("underline-offset-2");
});


test("Badge solid ai keeps on-fill icon colour; WorkflowGraph outline is not under the mask", () => {
  wrap(<Badge tone="ai" variant="solid" icon={<Icons.Sparkles />}>Solid</Badge>);
  expect(screen.getByText("Solid").querySelector("svg")!.parentElement!.className).not.toContain("text-hz-ai-2");
  const { container } = wrap(<WorkflowGraph />);
  const scroller = container.querySelector("[role=group]")!;
  expect(scroller.className).toContain("mask-image");
  expect(scroller.className).not.toContain("ring-1");
  expect(scroller.parentElement!.className).toContain("ring-hz-line");
});
