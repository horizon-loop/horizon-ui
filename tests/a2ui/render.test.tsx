/* @horizonloop/a2ui renders the A2UI fixtures with HorizonUI: data binding, actions and validation go through the A2UI
 * renderer, every class it draws exists in the stylesheet, and the OpenUI library renders OpenUI Lang with the same views. */
import { readFileSync, readdirSync } from "node:fs";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { setTimeout as sleep } from "node:timers/promises";
import { Renderer } from "@openuidev/react-lang";
import type { ActionPayload } from "@a2ui/web_core";
import { HorizonA2UISurface, createHorizonProcessor, horizonCatalog, views } from "../../packages/a2ui/src/index";
import { horizonOpenUILibrary } from "../../packages/a2ui/src/openui";
import { classExists } from "../../scripts/class-matcher";

const FIXTURES = readdirSync("a2ui/fixtures").filter((f) => f.endsWith(".json")).sort();
const fixture = (name: string) => JSON.parse(readFileSync(`a2ui/fixtures/${name}`, "utf8"));
const settle = () => act(() => sleep(30));

/** Renders a fixture's surface (or the given messages); returns the actions the user's interactions send to the agent. */
async function show(name: string, messages = fixture(name)) {
  const actions: ActionPayload[] = [];
  const processor = createHorizonProcessor((a) => { actions.push(a); });
  processor.processMessages(messages);
  const surface = processor.model.surfacesMap.get(messages[0].createSurface.surfaceId)!;
  const view = render(<HorizonA2UISurface surface={surface} />);
  await settle();
  return { ...view, actions, surface };
}

let consoleErrors: unknown[][] = [];
beforeEach(() => {
  consoleErrors = [];
  vi.spyOn(console, "error").mockImplementation((...args) => { consoleErrors.push(args); });
  vi.spyOn(console, "warn").mockImplementation((...args) => { consoleErrors.push(args); });
});
afterEach(() => {
  vi.restoreAllMocks();
});

test("every catalog component has a HorizonUI view", () => {
  expect(Object.keys(views).sort()).toEqual([...horizonCatalog.components.keys()].sort());
});

const css = readFileSync("dist/horizon-ui.css", "utf8");

describe.each(FIXTURES)("fixture %s", (name) => {
  test("renders without console errors, with every class in the stylesheet", async () => {
    const { container } = await show(name);
    expect(container.textContent?.length).toBeGreaterThan(20);
    expect(consoleErrors).toEqual([]);
    const classes = new Set([...container.querySelectorAll("[class]")].flatMap((el) => [...el.classList]));
    const missing = [...classes].filter((c) => !/^lucide(-[a-z0-9-]+)?$/.test(c) && c !== "hz-root" && !classExists(css, c));
    expect(missing).toEqual([]);
  });
});

test("approval card: the decision is written to the data model and sent with the action", async () => {
  const { actions, surface } = await show("approval-card.json");
  expect(screen.getByText("Run the billing migration?")).toBeTruthy();
  expect(screen.getByText(/npm run db:migrate/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /allow once/i }));
  await settle();
  expect(surface.dataModel.get("/approval/decision")).toBe("allow-once");
  expect(actions).toHaveLength(1);
  expect(actions[0]).toMatchObject({ name: "approval.decided", context: { requestId: "req-7f3a", decision: "allow-once" } });
});

test("a Text labelling a Button takes the button's colour, plain and as Markdown", async () => {
  const { container } = await show("inline", [
    { version: "1.0", createSurface: { surfaceId: "s", catalogId: horizonCatalog.id } },
    { version: "1.0", updateComponents: { surfaceId: "s", components: [
      { id: "root", component: "Row", children: ["book", "rich"] },
      { id: "book", component: "Button", variant: "primary", child: "bookLabel", action: { event: { name: "book" } } },
      { id: "bookLabel", component: "Text", text: "Book table" },
      { id: "rich", component: "Button", variant: "primary", child: "richLabel", action: { event: { name: "rich" } } },
      { id: "richLabel", component: "Text", text: "**Book** now" },
    ] } },
  ]);
  const [plain, rich] = [...container.querySelectorAll("button")];
  expect(plain.textContent).toBe("Book table");
  expect([...plain.querySelectorAll("[class]")].flatMap((el) => [...el.classList])).not.toContain("text-hz-fg");
  const markdown = rich.querySelector(".text-inherit")!;
  expect(markdown.textContent).toBe("Book now");
  expect(markdown.classList).not.toContain("text-hz-fg");
  expect(consoleErrors).toEqual([]);
});

test("run summary: data model updates after the components reach the view", async () => {
  await show("run-summary.json");
  expect(screen.getAllByText("Done").length).toBeGreaterThan(0);
  expect(screen.getByText("214 / 214")).toBeTruthy();
  expect(screen.getAllByText("$0.63").length).toBe(2); // the Stat (formatCurrency) and TokenUsage
  expect(screen.getByText("Run ./gradlew test")).toBeTruthy();
});

test("settings form: inputs write to the data model, checks block an invalid save", async () => {
  const { actions, surface, container } = await show("settings-form.json");
  const name = screen.getByDisplayValue("Apollo") as HTMLInputElement;
  const save = () => screen.getByRole("button", { name: "Save settings" }) as HTMLButtonElement;

  fireEvent.change(name, { target: { value: "Hermes" } });
  await settle();
  expect(surface.dataModel.get("/settings/name")).toBe("Hermes");
  fireEvent.click(save());
  await settle();
  expect(actions.at(-1)).toMatchObject({ name: "settings.save", context: { settings: { name: "Hermes", model: "apollo-deep", budget: 120 } } });

  fireEvent.change(name, { target: { value: "" } });
  await settle();
  expect(container.textContent).toContain("Give the agent a name.");
  expect(save().disabled).toBe(true);
});

test("diff review: a hunk decision updates the files and carries the hunk as metadata", async () => {
  const { actions, surface } = await show("diff-review.json");
  expect(screen.getByText("billing/InvoiceService.kt")).toBeTruthy();
  fireEvent.click(screen.getAllByRole("button", { name: "Accept hunk" })[0]);
  await settle();
  expect(surface.dataModel.get("/review/files/0/hunks/0/status")).toBe("accepted");
  expect(actions.at(-1)).toMatchObject({
    name: "review.hunkDecided",
    context: { changeId: "chg-118" },
    metadata: { extensions: { horizonui: { fileIndex: 0, hunkId: "h1", decision: "accepted" } } },
  });
});

test("OpenUI Lang renders with the HorizonUI library", async () => {
  const program = [
    'root = Column([title, stat, btn])',
    'title = Text("Deploy finished")',
    'stat = Stat("Build time", "3m 12s")',
    'btn = Button(@ToAssistant("Show the logs"), null, "primary", "Show logs")',
  ].join("\n");
  render(<Renderer response={program} library={horizonOpenUILibrary} />);
  await settle();
  expect(screen.getByText("Deploy finished")).toBeTruthy();
  expect(screen.getByText("3m 12s")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Show logs" })).toBeTruthy();
  expect(horizonOpenUILibrary.prompt().length).toBeGreaterThan(1000);
  expect(consoleErrors).toEqual([]);
});
