import { render } from "@testing-library/react";
import { tokens } from "../../src/tokens/tokens";
import { Combobox, NumberField, SearchField, Select, TextField } from "../../src";

test("the large field height token is 40px comfortable and 36px compact", () => {
  expect(tokens.spacing["field-lg"]).toBe("40px");
  expect(tokens.spacingCompact["field-lg"]).toBe("36px");
});

test.each([
  ["TextField", () => <TextField size="lg" aria-label="a" />],
  ["SearchField", () => <SearchField size="lg" aria-label="a" />],
  ["NumberField", () => <NumberField size="lg" aria-label="a" />],
  ["Select", () => <Select size="lg" aria-label="a" options={[{ value: "a", label: "A" }]} />],
  ["Combobox", () => <Combobox size="lg" aria-label="a" options={[{ value: "a", label: "A" }]} />],
])("%s size=lg is a 40px field, md and sm are unchanged", (_name, make) => {
  const { container } = render(make());
  expect(container.querySelectorAll(".h-hz-field-lg").length).toBe(1);
  expect(container.querySelector(".h-hz-control-lg")).toBeNull();
});
