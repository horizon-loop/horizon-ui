import { render, screen, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { HorizonProvider } from "../../src";
import { ProjectSettingsBench } from "../../playground/src/screens/ProjectSettingsBench";
import { initialSettings, isCorrect } from "../../scripts/agent-bench/settings";

vi.mock("@horizonloop/ui", async () => await import("../../src"));

beforeEach(() => { delete window.__benchSave; });

async function rowMenu(user: UserEvent, name: string, item: string) {
  await user.click(screen.getByRole("button", { name: `Actions for ${name}` }));
  await user.click(await screen.findByRole("menuitem", { name: item }));
}

test("the bench task, done by a person, saves exactly the expected settings once", async () => {
  const user = userEvent.setup();
  render(<HorizonProvider><ProjectSettingsBench /></HorizonProvider>);

  const name = screen.getByLabelText("Project name");
  await user.clear(name);
  await user.type(name, "Atlas");
  await user.click(screen.getByRole("combobox", { name: "Visibility" }));
  await user.click(await screen.findByRole("option", { name: "Internal" }));

  await user.click(screen.getByRole("tab", { name: "Members" }));
  await rowMenu(user, "Priya Shah", "Make admin");
  await rowMenu(user, "Tom Becker", "Remove");
  const confirm = await screen.findByRole("dialog", { name: "Remove Tom Becker?" });
  await user.click(within(confirm).getByRole("button", { name: "Remove" }));
  expect(screen.queryByText("Tom Becker")).toBeNull();

  await user.click(screen.getByRole("tab", { name: "Notifications" }));
  await user.click(screen.getByRole("button", { name: "Email" }));
  await user.click(screen.getByRole("switch", { name: "Deploy failures" }));
  await user.click(screen.getByRole("switch", { name: "Weekly digest" }));

  await user.click(screen.getByRole("button", { name: "Save settings" }));
  expect(window.__benchSave).toHaveLength(1);
  expect(isCorrect(window.__benchSave!)).toBe(true);
});

test("the scorer refuses an untouched save, a second save and a Slack change", () => {
  const untouched = initialSettings();
  expect(isCorrect([untouched])).toBe(false);
  const done = { ...initialSettings(), name: "Atlas", visibility: "internal" };
  done.members = done.members.filter((m) => m.id !== "tom-becker").map((m) => (m.id === "priya-shah" ? { ...m, role: "admin" as const } : m));
  done.email = { "deploy-failures": true, "weekly-digest": false, mentions: true };
  expect(isCorrect([done])).toBe(true);
  expect(isCorrect([done, done])).toBe(false);
  expect(isCorrect([{ ...done, slack: { ...done.slack, "new-members": true } }])).toBe(false);
});
