import { readFileSync } from "node:fs";

// dist is built once by tests/global-setup.ts (no writes to committed generated files).
const css = readFileSync("dist/horizon-ui.css", "utf8");
// Full rule text including nested rules (the built CSS keeps native nesting).
const block = (sel: string) => {
  const at = css.search(new RegExp(`^\\s*${sel.replace(/[.[\]]/g, "\\$&")}\\s*\\{`, "m"));
  if (at < 0) return "";
  let depth = 0;
  for (let i = css.indexOf("{", at); i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}" && --depth === 0) return css.slice(at, i + 1);
  }
  return "";
};
const rule = (sel: string) => css.match(new RegExp(`${sel.replace(/[.[\]]/g, "\\$&")}\\s*\\{[^}]*\\}`))?.[0] ?? "";

const has = (sel: string) => new RegExp(`\\.${sel.replace(/[[\]:/.]/g, (m) => "\\\\" + m)}\\s*[{,:]`).test(css);

test("token colour utilities ship even when unused", () => {
  for (const c of ["bg-hz-surface", "text-hz-fg-muted", "border-hz-line", "bg-hz-accent-tint", "text-hz-syn-keyword", "bg-hz-cat-3"]) {
    expect(has(c), c).toBe(true);
  }
});

test("layout families ship", () => {
  for (const c of ["flex", "grid", "items-center", "justify-between", "gap-2", "p-4", "px-3", "w-full", "min-w-0", "truncate", "overflow-hidden", "relative", "absolute", "inset-0"]) {
    expect(has(c), c).toBe(true);
  }
});

test("hz custom utilities ship", () => {
  for (const c of ["shadow-hz-1", "shadow-hz-4", "shadow-hz-ai-glow", "bg-hz-ai", "text-hz-ai", "border-hz-ai", "hz-ai-shimmer", "hz-focus-ring", "hz-animate-pop-in", "hz-stream-tail", "rounded-hz-card", "text-hz-sm", "h-hz-control-md", "font-hz-mono",
    "bg-hz-key", "bg-hz-tray", "bg-hz-groove", "shadow-hz-key", "shadow-hz-key-down", "shadow-hz-tray", "shadow-hz-well", "hz-key", "hz-tray", "hz-well", "hz-field", "hz-live-dot-ai", "hz-caps", "hz-live-dot", "bg-hz-well", "bg-hz-ink", "text-hz-on-ink", "rounded-hz-tray", "h-hz-key",
    "shadow-hz-focus", "shadow-hz-fill", "shadow-hz-thumb", "shadow-hz-ai-fill", "hz-key-ghost", "bg-hz-key-hover", "bg-hz-ink-fill", "bg-hz-accent-fill", "bg-hz-thumb", "hz-animate-wave", "hz-animate-draw"]) {
    expect(has(c), c).toBe(true);
  }
});

test("no default Tailwind palette colours", () => {
  expect(has("bg-red-500")).toBe(false);
  expect(has("text-blue-600")).toBe(false);
});

test("reduced motion rule and fonts are present", () => {
  expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
  expect(css).toContain('font-family: "Inter Variable"');
  expect(css).toContain('font-family: "JetBrains Mono Variable"');
});

test("dark block comes after the light theme values", () => {
  expect(css.indexOf('[data-hz-theme="dark"]')).toBeGreaterThan(css.indexOf("--color-hz-surface"));
});

test("every token colour variable survives in the built CSS", () => {
  const tokens = readFileSync("src/styles/tokens.css", "utf8");
  const vars = [...new Set([...tokens.matchAll(/(--color-hz-[a-z0-9-]+)\s*:/g)].map((m) => m[1]))];
  expect(vars.length).toBe(86);
  const missing = vars.filter((v) => !new RegExp(`${v}\\s*:`).test(css));
  expect(missing).toEqual([]);
});

test("shadow utilities compose through Tailwind's ring chain", () => {
  expect(rule(".shadow-hz-well")).toContain("--tw-ring-shadow");
  expect(rule(".shadow-hz-well")).toContain("--tw-shadow: var(--hz-shadow-well)");
  expect(rule(".hz-key")).toContain("--tw-ring-shadow");
  for (const n of ["1", "2", "3", "4", "btn", "inset", "hi", "key", "key-down", "tray", "well", "ai-glow", "ai-fill", "focus", "fill", "thumb"]) {
    expect(rule(`.shadow-hz-${n}`), n).toContain("--tw-ring-shadow");
  }
  expect(rule(".hz-tray")).toContain("--tw-ring-shadow");
  expect(rule(".hz-well")).toContain("--tw-ring-shadow");
});

test("keycap pressed and hover state hooks", () => {
  const key = block(".hz-key");
  expect(key).toMatch(/\[data-state="?on"?\]/);
  expect(key).toMatch(/\[aria-pressed="?true"?\]/);
  expect(key).toContain("[data-hz-hover]");
  expect(key).toContain("--hz-shadow-key-down");
});

test("keycap hover tints the face without lifting; the press still sinks", () => {
  const key = block(".hz-key");
  const hover = key.slice(key.indexOf(":hover"), key.indexOf("}", key.indexOf(":hover")));
  expect(hover).toContain(":not(:active)");
  expect(hover).toContain("[data-hz-hover]");
  expect(hover).toContain("linear-gradient(var(--color-hz-hover), var(--color-hz-hover)), var(--hz-gradient-key)");
  expect(hover).not.toContain("transform");
  expect(hover).not.toContain("box-shadow");
  expect(css).not.toContain("--hz-shadow-key-hover");
  expect(key).toContain("translateY(1px)");
});

test("hz-well is rest-only; hz-field owns the focus lift and the hover twin (R37)", () => {
  expect(block(".hz-well")).not.toContain(":focus-within");
  expect(block(".hz-well")).not.toContain("[data-hz-focused]");
  const field = block(".hz-field");
  expect(field).toContain(":focus-within");
  expect(field).toContain("[data-hz-focused]");
  expect(field).toContain("--hz-shadow-focus");
  expect(field).toContain("[data-hz-hover]");
  expect(field).toContain(":hover");
  expect(rule(".hz-field")).toContain("--tw-ring-shadow");
  expect(has("hz-live-dot-ai")).toBe(true);
});

test("reduced-motion attribute rule covers pseudo-elements; wave/draw keyframes ship", () => {
  expect(css).toMatch(/\[data-hz-reduced-motion="?true"?\][^{]*::before/);
  expect(css).toContain("@keyframes hz-wave");
  expect(css).toContain("@keyframes hz-draw");
});

test("skeleton uses hover-2 to pressed sweep", () => {
  expect(rule(".hz-animate-skeleton")).toContain("var(--color-hz-pressed)");
});

test("ring width utilities ship (R25)", () => {
  for (const c of ["ring", "ring-0", "ring-2", "ring-4", "ring-inset", "ring-offset-1", "ring-offset-2"]) {
    expect(has(c), c).toBe(true);
  }
});

test("shimmer band rests and ends off-element (no repeat, resting position past the edge)", () => {
  const sh = block(".hz-animate-shimmer");
  expect(sh).toContain("background-repeat: no-repeat");
  expect(sh).toMatch(/background-position:\s*200% 0/);
  const kf = css.match(/@keyframes hz-shimmer\s*\{[^}]*\{[^}]*\}[^}]*\{[^}]*\}/)?.[0] ?? "";
  expect(kf).toMatch(/from\s*\{\s*background-position:\s*200% 0/);
  expect(kf).toMatch(/to\s*\{\s*background-position:\s*-100% 0/);
});

test("track strokes and fills compile", () => {
  for (const c of ["stroke-hz-hover-2", "stroke-hz-ink", "bg-hz-hover-2", "bg-hz-ink"]) expect(has(c), c).toBe(true);
});

test("hz-ai-ring is a masked gradient ring that does not capture the pointer", () => {
  expect(has("hz-ai-ring")).toBe(true);
  const b = block(".hz-ai-ring");
  expect(b).toContain("::before");
  expect(b).toContain("pointer-events");
  expect(b).toMatch(/mask-composite/);
});

test("the reset and the reduced-motion override reach only HorizonUI trees, never the host page", () => {
  // Every rule whose selector starts with an element or `*` (outside Tailwind's @property fallbacks) restyles the host page.
  const css2 = css.replace(/@layer properties \{[\s\S]*?\n\}\n/, "");
  const global = css2.match(/^\s*(\*|html|body|h[1-6]|ol|ul|img|button|input|a|hr|::placeholder)[\s,{][^{]*\{/gm) ?? [];
  expect(global).toEqual([]);
  expect(css).toMatch(/:where\(\.hz-root\) h1,\s*:where\(\.hz-root\) h2/);
  expect(css).toMatch(/:where\(\.hz-root\),\s*:where\(\.hz-root\) \*,/);
});
