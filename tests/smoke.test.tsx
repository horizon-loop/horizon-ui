import { renderToString } from "react-dom/server";
import * as HZ from "../src/index";
import { expected } from "./expected-exports";

const isComponent = (k: string, v: unknown) =>
  /^[A-Z]/.test(k) && (typeof v === "function" || (typeof v === "object" && v !== null && "$$typeof" in (v as object)));
const components = Object.entries(HZ).filter(([k, v]) => isComponent(k, v)) as [string, React.ComponentType<any>][];

test.each(expected)("%s is exported", (name) => {
  expect(HZ).toHaveProperty(name);
});

// Portal renders null under SSR (Radix mounts portals after hydration), so it cannot exceed the baseline.
// Portal has no markup of its own; CommandPalette is closed by default with no trigger (⌘K opens it), so it renders nothing on the server.
const SSR_EMPTY = new Set(["Portal", "CommandPalette"]);

test.each(components)("%s renders with zero props, light and dark", (name, C) => {
  for (const theme of ["light", "dark"] as const) {
    const baseline = renderToString(<HZ.HorizonProvider theme={theme} />);
    const html = renderToString(<HZ.HorizonProvider theme={theme}><C /></HZ.HorizonProvider>);
    if (!SSR_EMPTY.has(name)) expect(html.length).toBeGreaterThan(baseline.length);
    expect(html).not.toMatch(/undefined|NaN|\[object Object\]/);
  }
});
