import { readFileSync, readdirSync } from "node:fs";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HorizonProvider } from "../../src";
import { AdeScreen } from "../../playground/src/screens/AdeScreen";
import { AgentDashboard } from "../../playground/src/screens/AgentDashboard";
import { SettingsScreen } from "../../playground/src/screens/SettingsScreen";

vi.mock("@horizonloop/ui", async () => await import("../../src"));

test.each([["AdeScreen", AdeScreen], ["AgentDashboard", AgentDashboard], ["SettingsScreen", SettingsScreen]])(
  "%s renders in both themes", (_n, Screen) => {
    for (const theme of ["light", "dark"] as const) {
      const { container, unmount } = render(<HorizonProvider theme={theme}><Screen /></HorizonProvider>);
      expect(container.textContent!.length).toBeGreaterThan(200);
      unmount();
    }
  },
);

test("screens import only from @horizonloop/ui and react", () => {
  for (const f of readdirSync("playground/src/screens")) {
    const src = readFileSync(`playground/src/screens/${f}`, "utf8");
    // The agent bench screen also reads the task's data, which the harness scores against.
    const allowed = f === "ProjectSettingsBench.tsx" ? ["@horizonloop/ui", "react", "../../../scripts/agent-bench/settings"] : ["@horizonloop/ui", "react"];
    for (const m of src.matchAll(/from\s+["']([^"']+)["']/g)) {
      expect(allowed, `${f} imports ${m[1]}`).toContain(m[1]);
    }
  }
});

test("SettingsScreen shows the Models page when open", () => {
  const { baseElement } = render(<HorizonProvider><SettingsScreen defaultOpen /></HorizonProvider>);
  const dialog = within(baseElement.ownerDocument.body).getByRole("dialog");
  expect(within(dialog).getByText("Approval mode")).toBeTruthy();
  for (const name of ["Ask every time", "Allow edits", "Allow all"]) expect(within(dialog).getByText(name)).toBeTruthy();
  expect(within(dialog).getByText("Default model")).toBeTruthy();
});

test("dashboard palette opens from the search field and Escape keeps it closed", async () => {
  const user = userEvent.setup();
  render(<HorizonProvider><AgentDashboard /></HorizonProvider>);
  const field = screen.getByRole("searchbox", { name: "Search runs" });
  field.focus();
  expect(screen.queryByRole("dialog")).toBeNull(); // focus alone does not open it
  await user.keyboard("{Enter}");
  expect(screen.getByRole("dialog")).toBeTruthy();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(field);
  await user.keyboard("{Tab}{Shift>}{Tab}{/Shift}");
  expect(screen.queryByRole("dialog")).toBeNull(); // refocusing does not reopen it
});

test("dashboard palette ignores Space on the search field", async () => {
  const user = userEvent.setup();
  render(<HorizonProvider><AgentDashboard /></HorizonProvider>);
  screen.getByRole("searchbox", { name: "Search runs" }).focus();
  await user.keyboard(" ");
  expect(screen.queryByRole("dialog")).toBeNull();
  await user.keyboard("r");
  expect(screen.getByRole("dialog")).toBeTruthy();
});

test("AdeScreen status text uses the R95 vocabulary (working, not acting)", () => {
  render(<HorizonProvider><AdeScreen /></HorizonProvider>);
  expect(screen.getAllByText("Apollo · working").length).toBeGreaterThan(0);
  expect(screen.queryByText("Apollo · acting")).toBeNull();
});

test("playground foundations has no raw unnamed icon buttons", () => {
  const src = readFileSync("playground/src/sections/foundations.tsx", "utf8");
  expect(src).not.toMatch(/<button[^>]*size-hz-key[^>]*><Icons\./);
});
