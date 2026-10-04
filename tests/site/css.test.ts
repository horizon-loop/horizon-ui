import { readFileSync } from "node:fs";

/* The website's own stylesheet sits next to the live components. A site rule whose class name the library also uses
 * (any hz-* class or Tailwind utility the components carry, e.g. `sticky`) restyles those components: the hero's yellow
 * post-it once painted itself over every sticky DataGrid header. dist/horizon-ui.css holds every class the components use. */
const classes = (css: string) => new Set([...css.replace(/\\./g, "").matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1]));

test("website class names never reuse a library class", () => {
  const site = classes(readFileSync("site/src/shared/site.css", "utf8"));
  const lib = classes(readFileSync("dist/horizon-ui.css", "utf8"));
  expect([...site].filter((c) => lib.has(c))).toEqual([]);
});
