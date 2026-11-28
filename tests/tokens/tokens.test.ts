import { tokens } from "../../src/tokens/tokens";
import { readFileSync } from "node:fs";
import { renderTokensCss, renderTokensJson } from "../../scripts/build-tokens";

test("dark defines exactly the keys light defines", () => {
  expect(Object.keys(tokens.color.dark).sort()).toEqual(Object.keys(tokens.color.light).sort());
  expect(Object.keys(tokens.shadow.dark).sort()).toEqual(Object.keys(tokens.shadow.light).sort());
  expect(Object.keys(tokens.gradient.dark).sort()).toEqual(Object.keys(tokens.gradient.light).sort());
});

test("every colour is an oklch() or color-mix() value", () => {
  for (const v of [...Object.values(tokens.color.light), ...Object.values(tokens.color.dark)]) {
    expect(v).toMatch(/^(oklch\(|color-mix\()/);
  }
});

test("required semantic and tactile tokens exist", () => {
  const required = [
    "canvas", "panel", "surface", "raised", "overlay", "inset", "field",
    "fg", "fg-muted", "fg-subtle", "fg-disabled", "fg-on-accent", "ink", "on-ink", "on-fill",
    "line", "line-strong", "line-soft", "hover", "hover-2", "pressed", "selected", "selected-inactive", "focus-ring",
    "key-top", "key-bot", "key-ring", "key-down", "tray-top", "tray-bot", "well", "live",
    "accent", "accent-hover", "accent-tint", "accent-fg",
    "success", "success-tint", "success-fg", "warning", "warning-tint", "warning-fg",
    "danger", "danger-tint", "danger-fg", "info", "info-tint", "info-fg",
    "cat-1", "cat-2", "cat-3", "cat-4", "cat-5", "cat-6", "cat-7", "cat-8",
    "syn-keyword", "syn-string", "syn-number", "syn-comment", "syn-doc", "syn-function",
    "syn-type", "syn-constant", "syn-field", "syn-annotation", "syn-operator", "syn-tag",
    "ai-1", "ai-2", "ai-3", "vcs-added", "vcs-modified", "vcs-deleted", "vcs-conflict",
    "tooltip", "tooltip-fg", "caret-row", "selection-text", "scrim",
  ];
  for (const k of required) expect(tokens.color.light).toHaveProperty(k);
  for (const k of ["1", "2", "3", "4", "btn", "inset", "hi", "key", "key-down", "tray", "well", "ai-glow", "ai-fill"]) expect(tokens.shadow.light).toHaveProperty(k);
  for (const k of ["key", "tray", "groove"]) expect(tokens.gradient.light).toHaveProperty(k);
  expect(tokens.gradient.light).not.toHaveProperty("groove-h");
});

test("HorizonUI 1.1 radius tiers and soft depth", () => {
  expect(tokens.radius).toEqual({ chip: "6px", control: "8px", field: "8px", key: "8px", card: "12px", tray: "16px", window: "16px" });
  expect(tokens.shadow.dark.tray).toContain("0 10px 28px oklch(0% 0 0 / 0.35)");
  expect(tokens.shadow.dark["ai-fill"]).toBe("0 0 0 1px color-mix(in oklch, var(--color-hz-ai-2) 45%, transparent)");
});

test("dark syntax keyword is not an orange hue (HorizonUI palette, not a borrowed scheme)", () => {
  const hue = Number(tokens.color.dark["syn-keyword"].match(/oklch\([\d.]+% [\d.]+ ([\d.]+)/)![1]);
  expect(hue < 30 || hue > 90).toBe(true);
});

test("css has @theme with light values and a dark override block after it", () => {
  const css = renderTokensCss(tokens);
  const themeAt = css.indexOf("@theme {");
  const darkAt = css.indexOf('[data-hz-theme="dark"]');
  expect(themeAt).toBeGreaterThanOrEqual(0);
  expect(darkAt).toBeGreaterThan(themeAt);
  expect(css).toContain(`--color-hz-surface: ${tokens.color.light.surface};`);
  expect(css.slice(darkAt)).toContain(`--color-hz-surface: ${tokens.color.dark.surface};`);
  expect(css).toContain("--hz-shadow-key:");
  expect(css).toContain("--hz-gradient-tray:");
  expect(css).toContain('[data-hz-density="compact"]');
});

test("nested light theme and comfortable density blocks repeat the values", () => {
  const css = renderTokensCss(tokens);
  const lightAt = css.indexOf('[data-hz-theme="light"] {');
  expect(lightAt).toBeGreaterThan(css.indexOf('[data-hz-theme="dark"]'));
  const block = css.slice(lightAt, css.indexOf("}", lightAt));
  expect(block).toContain("color-scheme: light;");
  for (const [k, v] of Object.entries(tokens.color.light)) expect(block).toContain(`--color-hz-${k}: ${v};`);
  for (const [k, v] of Object.entries(tokens.shadow.light)) expect(block).toContain(`--hz-shadow-${k}: ${v};`);
  for (const [k, v] of Object.entries(tokens.gradient.light)) expect(block).toContain(`--hz-gradient-${k}: ${v};`);
  const cAt = css.indexOf('[data-hz-density="comfortable"] {');
  expect(cAt).toBeGreaterThan(0);
  const cBlock = css.slice(cAt, css.indexOf("}", cAt));
  for (const [k, v] of Object.entries(tokens.spacing)) expect(cBlock).toContain(`--spacing-hz-${k}: ${v};`);
});

test("new shadow and gradient tokens exist in both themes (R21, R22)", () => {
  for (const k of ["focus", "fill", "thumb"]) {
    expect(tokens.shadow.light).toHaveProperty(k);
    expect(tokens.shadow.dark).toHaveProperty(k);
  }
  for (const k of ["ink", "accent", "thumb"]) {
    expect(tokens.gradient.light).toHaveProperty(k);
    expect(tokens.gradient.dark).toHaveProperty(k);
  }
  expect(tokens.shadow.dark["4"]).toContain("0 36px 90px oklch(0% 0 0 / 0.7)");
});

test("committed generated files match the generator (drift)", () => {
  expect(readFileSync("src/styles/tokens.css", "utf8")).toBe(renderTokensCss(tokens));
  expect(readFileSync("src/tokens/tokens.json", "utf8")).toBe(JSON.stringify(renderTokensJson(tokens), null, 2) + "\n");
});

test("tokens.json gradient utilities name utilities that exist in tactile.css", () => {
  const tactile = readFileSync("src/styles/tactile.css", "utf8");
  const json = renderTokensJson(tokens);
  expect(json.gradients.length).toBe(Object.keys(tokens.gradient.light).length);
  for (const g of json.gradients) expect(tactile, `${g.name} -> ${g.utility}`).toContain(`@utility ${g.utility} `);
  expect(Object.fromEntries(json.gradients.map((g) => [g.name, g.utility]))).toMatchObject({ ink: "bg-hz-ink-fill", accent: "bg-hz-accent-fill", thumb: "bg-hz-thumb" });
});
