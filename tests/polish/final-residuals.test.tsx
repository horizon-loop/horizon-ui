import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { DockPanel, HorizonProvider, Tabs } from "../../src";

const view = (ui: React.ReactElement) => render(<HorizonProvider>{ui}</HorizonProvider>);

test("DockPanel keeps its body mounted across tab switches and every aria-controls resolves", async () => {
  const mounts = vi.fn();
  function Body() { useEffect(() => { mounts(); }, []); return <p>Body</p>; }
  view(<DockPanel title="Problems" tabs={[{ id: "a", label: "Current file" }, { id: "b", label: "Project" }]}><Body /></DockPanel>);
  await userEvent.click(screen.getByRole("tab", { name: /Project/ }));
  await userEvent.click(screen.getByRole("tab", { name: /Current file/ }));
  expect(mounts).toHaveBeenCalledTimes(1);
  for (const t of screen.getAllByRole("tab")) {
    const id = t.getAttribute("aria-controls");
    expect(id && document.getElementById(id)).toBeTruthy();
  }
});

test("DockPanel tabbed body uses the 13px chrome size like the untabbed body", () => {
  view(<DockPanel title="P" tabs={[{ id: "a", label: "A" }, { id: "b", label: "B" }]}>x</DockPanel>);
  const body = screen.getAllByRole("tabpanel").find((p) => !p.hidden)!;
  expect(body.className).toContain("text-hz-base");
  expect(body.className).not.toContain("text-hz-md");
});

test("Tabs without panels drop aria-controls so nothing dangles", () => {
  view(<Tabs aria-label="Filter" items={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />);
  for (const t of screen.getAllByRole("tab")) expect(t.hasAttribute("aria-controls")).toBe(false);
});
