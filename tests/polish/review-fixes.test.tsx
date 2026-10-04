import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import type { ReactElement } from "react";
import * as HZ from "../../src";
import { tokens } from "../../src/tokens/tokens";
import { luminance, ratio, solid } from "../tokens/colorMath";

const html = (ui: ReactElement) => {
  const { unmount } = render(<HZ.HorizonProvider>{ui}</HZ.HorizonProvider>);
  const out = `${document.body.innerHTML}\n${document.body.textContent}`;
  unmount();
  return out;
};
const SECTIONS = [{ id: "s", items: [{ id: "a", label: "Alpha" }] }];

test("Sidebar header and footer are demo only", () => {
  expect(html(<HZ.Sidebar />)).toContain("Horizon Loop");
  expect(html(<HZ.Sidebar />)).toContain("Ada Lovelace");
  const out = html(<HZ.Sidebar sections={SECTIONS} />);
  expect(out).not.toContain("Horizon Loop");
  expect(out).not.toContain("Ada Lovelace");
});

test("AppFrame stripes carry badge counts only in demo mode", () => {
  expect(html(<HZ.AppFrame />)).toContain('aria-label="Issues, 3"');
  const out = html(<HZ.AppFrame left={null} />);
  expect(out).not.toContain("Issues, 3");
  expect(out).not.toContain("Notifications, 2");
  expect(out).toContain('aria-label="Issues"');
});

test("ContextMeter limit is data: limit={undefined} drops the demo window", () => {
  expect(html(<HZ.ContextMeter />)).toContain("200k");
  expect(html(<HZ.ContextMeter limit={undefined} />)).not.toContain("200k");
});

test("ButtonGroup and Toolbar fall back to their demo children only with zero props", () => {
  expect(html(<HZ.ButtonGroup />)).toContain("Week");
  expect(html(<HZ.ButtonGroup children={undefined} />)).not.toContain("Week");
  expect(html(<HZ.Toolbar />)).toContain('aria-label="Draw"');
  expect(html(<HZ.Toolbar children={undefined} />)).not.toContain('aria-label="Draw"');
  expect(html(<HZ.Toolbar size="sm" />)).toContain('aria-label="Draw"');
});

test("Tree selected and defaultSelected are state, not data", () => {
  expect(html(<HZ.Tree selected="kotlin-service/README.md" />)).toContain("InvoiceService.kt");
  expect(html(<HZ.Tree defaultSelected="kotlin-service/README.md" />)).toContain("InvoiceService.kt");
});

test("Dialog and Sheet keep their demo with trigger, container, width and dismissible", () => {
  expect(html(<HZ.Dialog defaultOpen trigger={null} dismissible={false} />)).toContain("Rename file");
  expect(html(<HZ.Sheet defaultOpen trigger={<button>t</button>} width={500} />)).toContain("Workspace name");
});

test("Minimap viewport and Select/Combobox validation are presentation", () => {
  expect(html(<HZ.Minimap viewport={{ from: 3, to: 10 }} />)).toContain("data-minimap-row");
  expect(html(<HZ.Select validation="error" aria-label="s" />)).toContain("Runtime 21");
  expect(html(<HZ.Combobox validation="error" aria-label="c" />)).toContain("Checkout branch");
});

test("fallback assistant name is Apollo", () => {
  expect(html(<HZ.ChatMessage message={{ id: "1", role: "assistant", content: "hi" }} />)).toContain("Apollo");
  expect(html(<HZ.ChatThread messages={[]} />)).toContain("Ask Apollo");
  expect(html(<HZ.PromptComposer value="" />)).toContain("Message Apollo");
});

test("Card surfaces follow the per-level elevation mapping", () => {
  const cls = (e: 0 | 1 | 2 | 3 | 4) => html(<HZ.Card elevation={e} title="t" />);
  expect(cls(1)).toContain("bg-hz-surface");
  expect(cls(2)).toContain("bg-hz-raised");
  expect(cls(3)).toContain("bg-hz-overlay");
  expect(cls(4)).toContain("bg-hz-dialog");
});

test("dark tray surfaces sit at or above the panel they pop over", () => {
  const d = tokens.color.dark;
  for (const k of ["tray-top", "tray-bot"] as const) {
    expect(luminance(solid(d[k])), k).toBeGreaterThanOrEqual(luminance(solid(d.panel)));
  }
});

test("foundations-colors files dialog under Surfaces; Issues specimen tabs are neutral", () => {
  expect(readFileSync("playground/src/sections/foundations.tsx", "utf8")).toMatch(/"overlay", "dialog"/);
  const shell = readFileSync("playground/src/sections/shell.tsx", "utf8");
  expect(shell).toContain("This file");
  expect(shell).not.toContain('"Current File"');
});

test("README documents ChatThread suggestions", () => {
  expect(readFileSync("README.md", "utf8")).toMatch(/suggestions/);
});

test("ratio helper sanity", () => expect(ratio(solid("oklch(100% 0 0)"), solid("oklch(0% 0 0)"))).toBeGreaterThan(20));
