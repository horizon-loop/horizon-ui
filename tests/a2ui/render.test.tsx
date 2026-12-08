/* @horizonloop/a2ui renders the A2UI fixtures with HorizonUI: data binding, actions and validation go through the A2UI
 * renderer, every class it draws exists in the stylesheet, and the OpenUI library renders OpenUI Lang with the same views. */
import { readFileSync, readdirSync } from "node:fs";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { setTimeout as sleep } from "node:timers/promises";
import { createParser, parseStructuredRules, validate } from "@openuidev/lang-core";
import type { ActionPayload } from "@a2ui/web_core";
import { HorizonA2UISurface, createHorizonProcessor, horizonCatalog, views } from "../../packages/a2ui/src/index";
import { HorizonOpenUIRenderer, horizonOpenUILibrary } from "../../packages/a2ui/src/openui";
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

test("host identity: each component's host element carries its id, type and data path; the surface root its id", async () => {
  const { container } = await show("run-summary.json");
  expect(container.querySelector("[data-a2ui-surface]")?.getAttribute("data-a2ui-surface")).toBe("run");
  const host = (id: string) => [...container.querySelectorAll(`[data-a2ui-id="${id}"]`)];
  const [card] = host("root");
  expect(card.localName).toMatch(/^a2ui-react-card/);
  expect([card.getAttribute("data-a2ui-type"), card.getAttribute("data-a2ui-path")]).toEqual(["Card", "/"]);
  // A weighted child (its view sits in a flex wrapper) is found the same way.
  expect(host("statFiles").map((el) => el.getAttribute("data-a2ui-type"))).toEqual(["Stat"]);
  // Templated instances share the component id and differ by data path; each host holds its own instance's DOM.
  const runs = host("toolRun");
  expect(runs.length).toBeGreaterThan(1);
  expect(runs.map((el) => el.getAttribute("data-a2ui-path"))).toEqual(runs.map((_, i) => `/run/tools/${i}`));
  expect(runs.filter((el) => el.textContent?.includes("Run ./gradlew test"))).toHaveLength(1);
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

test("blueprint: stepping, opening a group and clicking a node write the view and send the node as metadata", async () => {
  const { actions, surface } = await show("blueprint.json");
  expect(screen.getByText("Step 3 of 5")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Next step" }));
  await settle();
  expect(surface.dataModel.get("/view/step")).toBe(3);
  expect(screen.getByText("Step 4 of 5")).toBeTruthy();
  fireEvent.click(screen.getByText("Registry").closest("button")!);
  await settle();
  expect(actions.at(-1)).toMatchObject({ name: "diagram.nodeOpened", metadata: { extensions: { horizonui: { nodeId: "registry" } } } });
  fireEvent.click(screen.getByRole("button", { name: /^Open Client app/ }));
  await settle();
  expect(surface.dataModel.get("/view/level")).toBe("client");
  expect(screen.getByText("from SSE stream")).toBeTruthy();
  expect(consoleErrors).toEqual([]);
});

test("question: the pick, the sent status and replies go to the data model and the actions", async () => {
  const { actions, surface } = await show("question.json");
  fireEvent.click(screen.getByRole("radio", { name: "Fixed 1 s, 5 tries" }));
  await settle();
  expect(surface.dataModel.get("/answer/value")).toEqual(["fixed"]);
  const reply = screen.getByRole("textbox", { name: "Reply to the agent" });
  fireEvent.change(reply, { target: { value: "What about jitter?" } });
  fireEvent.keyDown(reply, { key: "Enter" });
  await settle();
  expect(surface.dataModel.get("/question/thread/2")).toMatchObject({ author: "You", text: "What about jitter?" });
  expect(actions.at(-1)).toMatchObject({ name: "retry.replied", metadata: { extensions: { horizonui: { text: "What about jitter?" } } } });
  fireEvent.click(screen.getByRole("button", { name: "Send answer" }));
  await settle();
  expect(surface.dataModel.get("/answer/status")).toBe("answered");
  expect(actions.at(-1)).toMatchObject({ name: "retry.answered", context: { questionId: "q-retry", value: ["fixed"], other: "" } });
  expect(screen.getByText("Answered · 3 replies")).toBeTruthy();
});

test("question: Tell me more opens a field bound to moreText, Send reads Ask over submitLabel, and the answer carries the text", async () => {
  const messages = [
    { version: "1.0", createSurface: { surfaceId: "feed", catalogId: "https://horizonui.dev/a2ui/v1/catalog.json" } },
    { version: "1.0", updateComponents: { surfaceId: "feed", components: [{
      id: "root", component: "Question", title: "Where should notes live?",
      options: [{ id: "sqlite", label: "SQLite" }, { id: "json", label: "JSON files" }],
      allowOther: true, allowMore: true,
      value: { "@path": "/a/value" }, otherText: { "@path": "/a/other" }, moreText: { "@path": "/a/more" },
      morePlaceholder: "What should omp explain?", submitLabel: { "@path": "/a/label" },
      onSubmit: { event: { name: "feed.answer", context: { value: { "@path": "/a/value" }, other: { "@path": "/a/other" }, more: { "@path": "/a/more" } } } },
    }] } },
    { version: "1.0", updateDataModel: { surfaceId: "feed", path: "/", value: { a: { value: ["more"], more: "How much slower is search with JSON files at 5,000 notes?", label: "Answer" } } } },
  ];
  const { actions, surface } = await show("", messages);
  const field = screen.getByRole("textbox", { name: "What should the agent explain?" }) as HTMLInputElement;
  expect(field.value).toBe("How much slower is search with JSON files at 5,000 notes?");
  expect(field.placeholder).toBe("What should omp explain?");
  fireEvent.change(field, { target: { value: "And at 50,000?" } });
  await settle();
  expect(surface.dataModel.get("/a/more")).toBe("And at 50,000?");
  // Another pick: the bound submitLabel names the button. Back on Tell me more it reads Ask, the text kept.
  fireEvent.click(screen.getByRole("radio", { name: "SQLite" }));
  await settle();
  expect(screen.getByRole("button", { name: "Answer" })).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "Tell me more" }));
  await settle();
  expect((screen.getByRole("textbox", { name: "What should the agent explain?" }) as HTMLInputElement).value).toBe("And at 50,000?");
  fireEvent.click(screen.getByRole("button", { name: "Ask" }));
  await settle();
  expect(actions.at(-1)).toMatchObject({ name: "feed.answer", context: { value: ["more"], more: "And at 50,000?" } });
  expect(consoleErrors).toEqual([]);
});

test("review finding: apply, reply and opening another finding write the findings and carry the finding as metadata", async () => {
  const { actions, surface } = await show("review-finding.json");
  const reply = screen.getByRole("button", { name: "Reply" });
  fireEvent.click(reply);
  const field = screen.getByRole("textbox", { name: /^Reply to:/ });
  fireEvent.change(field, { target: { value: "Ship it with the key." } });
  fireEvent.keyDown(field, { key: "Enter" });
  await settle();
  expect(surface.dataModel.get("/review/findings/0/replies/2")).toMatchObject({ author: "You", text: "Ship it with the key." });
  expect(actions.at(-1)).toMatchObject({ name: "review.replied", context: { pullRequest: 212 }, metadata: { extensions: { horizonui: { findingId: "double-charge", text: "Ship it with the key." } } } });
  fireEvent.click(screen.getByRole("button", { name: "Apply fix" }));
  await settle();
  expect(surface.dataModel.get("/review/findings/0/status")).toBe("applying");
  expect(actions.at(-1)).toMatchObject({ name: "review.applyFix", metadata: { extensions: { horizonui: { findingId: "double-charge" } } } });
  fireEvent.click(screen.getByRole("button", { name: /^Major: Backoff ignores/ }));
  await settle();
  expect(surface.dataModel.get("/review/active")).toBe("retry-after");
  expect(screen.getByRole("heading", { name: "Backoff ignores the gateway's Retry-After header" })).toBeTruthy();
  expect(consoleErrors).toEqual([]);
});

test("OpenUI Lang renders with the HorizonUI library", async () => {
  const program = [
    'root = Column([title, stat, btn])',
    'title = Text("Deploy finished")',
    'stat = Stat("Build time", "3m 12s")',
    'btn = Button(@ToAssistant("Show the logs"), null, "primary", "Show logs")',
  ].join("\n");
  render(<HorizonOpenUIRenderer response={program} />);
  await settle();
  expect(screen.getByText("Deploy finished")).toBeTruthy();
  expect(screen.getByText("3m 12s")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Show logs" })).toBeTruthy();
  expect(horizonOpenUILibrary.prompt().length).toBeGreaterThan(1000);
  expect(consoleErrors).toEqual([]);
});

test("OpenUI Lang: a child slot takes components only", () => {
  const parser = createParser(horizonOpenUILibrary.toJSONSchema(), horizonOpenUILibrary.root);
  const errors = (src: string) => parser.parse(src).meta.errors.map((e) => e.code);
  expect(errors('root = Column([Text("hi")])')).toEqual([]);
  expect(errors('root = Column(["ts"])')).toEqual(["type-mismatch"]);
  expect(errors('root = Column([Card({label: "x"})])')).toEqual(["type-mismatch"]);
});

test("OpenUI Lang: a two-way prop stays bound to its $variable, and an input's rules show the first failing one", async () => {
  const program = [
    "root = Column([name, echo])",
    '$name = "Ada"',
    'name = TextField($name, "Name", null, null, null, null, null, null, null, {required: true, maxLength: 4})',
    'echo = Text("Hello " + $name)',
  ].join("\n");
  render(<HorizonOpenUIRenderer response={program} />);
  await settle();
  const field = screen.getByRole("textbox", { name: "Name" });
  expect(screen.getByText("Hello Ada")).toBeTruthy();
  // No error before the user changes the value, though "Ada" passes anyway.
  expect(field.getAttribute("aria-invalid")).not.toBe("true");
  fireEvent.change(field, { target: { value: "Adam!" } });
  await settle();
  expect(screen.getByText("Hello Adam!")).toBeTruthy();
  expect(screen.getByText(validate("Adam!", parseStructuredRules({ maxLength: 4 }))!)).toBeTruthy();
  fireEvent.change(field, { target: { value: "Ada" } });
  await settle();
  expect(screen.queryByText(validate("Adam!", parseStructuredRules({ maxLength: 4 }))!)).toBeNull();
  expect(consoleErrors).toEqual([]);
});

test("OpenUI Lang: a skipped positional prop (null) draws like an absent one", async () => {
  // The field's classes (its well's height comes from `size`), from the input up to the field's root.
  const classes = async (program: string) => {
    const { unmount } = render(<HorizonOpenUIRenderer response={program} />);
    await settle();
    const out: string[] = [];
    for (let el: HTMLElement | null = screen.getByRole("textbox", { name: "Name" }); el && out.length < 4; el = el.parentElement) out.push(el.className);
    unmount();
    return out;
  };
  const absent = await classes('root = Column([name])\nname = TextField("Ada", "Name")');
  const skipped = await classes('root = Column([name])\nname = TextField("Ada", "Name", null, null, null, null, null, null, null)');
  expect(skipped).toEqual(absent);
  expect(consoleErrors).toEqual([]);
});

test("oversized payloads are refused before validation, valid ones still render", () => {
  const messages = fixture("approval-card.json");
  const huge = structuredClone(messages);
  huge[1].updateComponents.components.push({ id: "spam", component: "Column", children: Array.from({ length: 10_001 }, (_, i) => `c${i}`) });
  const processor = createHorizonProcessor();
  expect(() => processor.processMessages(huge)).toThrow(/10001 items exceeds the limit of 10000/);
  expect(processor.model.surfacesMap.size).toBe(0);
  const [error, ...rest] = processor.processMessagesWithErrors(huge);
  expect(rest).toEqual([]);
  expect(error.error.code).toBe("VALIDATION_FAILED");
  expect(JSON.stringify(error)).toMatch(/exceeds the limit of 10000/);

  const capped = createHorizonProcessor(undefined, { limits: { maxValues: 50 } });
  expect(() => capped.processMessages(messages)).toThrow(/more than 50 values/);
  const reported: unknown[] = [];
  const quiet = createHorizonProcessor(undefined, { limits: { maxValues: 50 }, reportErrorsOnly: true, errorHandler: (e) => { reported.push(e); } });
  expect(() => quiet.processMessages(messages)).not.toThrow();
  expect(reported).toHaveLength(1);

  const ok = createHorizonProcessor();
  ok.processMessages(messages);
  expect(ok.model.surfacesMap.has(messages[0].createSurface.surfaceId)).toBe(true);
});
