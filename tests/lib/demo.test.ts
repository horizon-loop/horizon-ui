import { isDemo } from "../../src/lib/demo";

test("no props, or only inert ones, is demo", () => {
  expect(isDemo({})).toBe(true);
  expect(isDemo({ className: "x", ref: null, style: {}, id: "a", key: "k", "aria-label": "Tree", "data-testid": "t", onClick: () => {}, onValueChange: () => {} })).toBe(true);
});

test("any data or content prop turns demo off, even when its value is undefined", () => {
  expect(isDemo({ cost: undefined })).toBe(false);
  expect(isDemo({ children: undefined })).toBe(false);
  expect(isDemo({ items: [] })).toBe(false);
  expect(isDemo({ title: "T", className: "x" })).toBe(false);
});

test("presentation and state props do not turn demo off", () => {
  expect(isDemo({ size: "lg", variant: "accent", tone: "danger", density: "compact", state: "hover", disabled: true, open: true, selected: true, pressed: false })).toBe(true);
});

test("a component can name extra presentation props to ignore", () => {
  expect(isDemo({ open: true }, ["open"])).toBe(true);
  expect(isDemo({ open: true, title: "x" }, ["open"])).toBe(false);
});
