import { classExists } from "../../scripts/class-matcher";

const css = ".h-hz-control-md{height:1px}.bg-\\[linear-gradient\\(180deg\\,red\\,blue\\)\\]{background:x}";

test("prefix of a real class is not found", () => {
  expect(classExists(css, "h-hz-control")).toBe(false);
});
test("exact and arbitrary-value classes are found", () => {
  expect(classExists(css, "h-hz-control-md")).toBe(true);
  expect(classExists(css, "bg-[linear-gradient(180deg,red,blue)]")).toBe(true);
});
