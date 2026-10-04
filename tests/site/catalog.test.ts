import * as HZ from "../../src";
import { expected } from "../expected-exports";
import { CATALOG } from "../../site/src/shared/catalog";
import { sections } from "../../playground/src/sections/registry";

/* The website's component index and counts come from CATALOG; it must list every exported component exactly once,
 * and every group must have a kitchen-sink section to link to. */
test("site catalog lists every exported component exactly once", () => {
  const listed = CATALOG.flatMap((g) => g.components);
  expect(new Set(listed).size, "duplicates in CATALOG").toBe(listed.length);
  expect([...listed].sort()).toEqual([...expected].sort());
  for (const name of listed) expect(HZ, name).toHaveProperty(name);
});

test("every catalog group has kitchen-sink sections", () => {
  const groups = new Set(sections.map((s) => s.group));
  for (const g of CATALOG) expect(groups.has(g.group), g.group).toBe(true);
});
