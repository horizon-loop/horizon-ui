import { useRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRoving } from "../../src/lib/useRoving";

const IDS = ["a", "b", "c", "d"];
function Harness({ wrap, disabledIds = [], selectedId }: { wrap?: boolean; disabledIds?: string[]; selectedId?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const r = useRoving({ ids: IDS, disabled: (id) => disabledIds.includes(id), containerRef: ref, attr: "data-item-id", wrap, selectedId });
  return (
    <div ref={ref} onKeyDown={(e) => { r.onKeyDown(e); }}>
      {IDS.map((id) => (
        <button key={id} data-item-id={id} tabIndex={id === r.tabId ? 0 : -1} onFocus={() => r.onItemFocus(id)}>{id}</button>
      ))}
    </div>
  );
}
const stop = () => screen.getAllByRole("button").filter((b) => b.tabIndex === 0).map((b) => b.textContent);

test("one tab stop; arrows move it and focus", async () => {
  render(<Harness />);
  expect(stop()).toEqual(["a"]);
  screen.getByText("a").focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(screen.getByText("b"));
  expect(stop()).toEqual(["b"]);
  await userEvent.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(screen.getByText("a"));
});

test("clamps at both ends by default", async () => {
  render(<Harness />);
  screen.getByText("a").focus();
  await userEvent.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(screen.getByText("a"));
  await userEvent.keyboard("{End}{ArrowDown}");
  expect(document.activeElement).toBe(screen.getByText("d"));
  await userEvent.keyboard("{Home}");
  expect(document.activeElement).toBe(screen.getByText("a"));
});

test("wrap makes the ends meet", async () => {
  render(<Harness wrap />);
  screen.getByText("a").focus();
  await userEvent.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(screen.getByText("d"));
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(screen.getByText("a"));
});

test("disabled ids are skipped, including by Home and End", async () => {
  render(<Harness disabledIds={["b", "a", "d"]} />);
  expect(stop()).toEqual(["c"]);
  screen.getByText("c").focus();
  await userEvent.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(screen.getByText("c"));
  await userEvent.keyboard("{Home}");
  expect(document.activeElement).toBe(screen.getByText("c"));
  await userEvent.keyboard("{End}");
  expect(document.activeElement).toBe(screen.getByText("c"));
});

test("focus resting on a disabled item acts from the tab stop", async () => {
  render(<Harness disabledIds={["b"]} />);
  screen.getByText("b").focus(); // e.g. clicked: the stop stays on a
  expect(stop()).toEqual(["a"]);
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(screen.getByText("c"));
});

test("selectedId is the tab stop until focus moves", () => {
  render(<Harness selectedId="c" />);
  expect(stop()).toEqual(["c"]);
});

test("modified arrows are left alone", async () => {
  render(<Harness />);
  screen.getByText("a").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  expect(document.activeElement).toBe(screen.getByText("a"));
});

function HHarness() {
  const ref = useRef<HTMLDivElement>(null);
  const r = useRoving({ ids: IDS, containerRef: ref, attr: "data-item-id", orientation: "horizontal" });
  return (
    <div ref={ref} onKeyDown={(e) => { r.onKeyDown(e); }}>
      {IDS.map((id) => <button key={id} data-item-id={id} tabIndex={id === r.tabId ? 0 : -1} onFocus={() => r.onItemFocus(id)}>{id}</button>)}
    </div>
  );
}

test("horizontal orientation uses Left/Right and ignores Up/Down", async () => {
  render(<HHarness />);
  screen.getByText("a").focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(screen.getByText("a"));
  await userEvent.keyboard("{ArrowRight}{ArrowRight}");
  expect(document.activeElement).toBe(screen.getByText("c"));
  await userEvent.keyboard("{ArrowLeft}");
  expect(document.activeElement).toBe(screen.getByText("b"));
});
