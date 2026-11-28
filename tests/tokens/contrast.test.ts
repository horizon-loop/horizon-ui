import { readFileSync } from "node:fs";
import { tokens } from "../../src/tokens/tokens";
import { luminance, mixWhite, over, parseOklch, ratio, solid } from "./colorMath";

const themes = ["light", "dark"] as const;
const c = (theme: (typeof themes)[number]) => tokens.color[theme] as Record<string, string>;
const min = (xs: number[]) => Math.min(...xs);

describe("fg-subtle (decision 6)", () => {
  const SURFACES = ["canvas", "panel", "surface", "raised", "overlay", "dialog", "inset", "field"];
  for (const theme of themes) {
    test(`fg-subtle is >= 4.5:1 on every ${theme} surface`, () => {
      for (const s of SURFACES) expect(ratio(solid(c(theme)["fg-subtle"]), solid(c(theme)[s])), `${theme} ${s}`).toBeGreaterThanOrEqual(4.5);
    });
    test(`fg-subtle stays below fg-muted in ${theme} (hierarchy kept)`, () => {
      expect(ratio(solid(c(theme)["fg-muted"]), solid(c(theme).surface))).toBeGreaterThan(ratio(solid(c(theme)["fg-subtle"]), solid(c(theme).surface)) + 0.5);
    });
  }
  test("gutter line numbers carry no extra opacity", () => {
    for (const f of ["src/components/shell/CodeEditor.tsx", "src/components/ai/InlineSuggestion.tsx"]) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/text-hz-fg-subtle[^"]*opacity-/);
    }
  });
});

describe("filled accent and danger keep white text (decision 3)", () => {
  for (const theme of themes) {
    test(`${theme}: fg-on-accent on the accent fill gradient and the danger fill is >= 4.5:1`, () => {
      const t = c(theme);
      const stops = [t["accent-solid"], mixWhite(t["accent-solid"], 5), t["danger-solid"]];
      for (const s of stops) expect(ratio(solid(t["fg-on-accent"]), solid(s)), `${theme} ${s}`).toBeGreaterThanOrEqual(4.5);
    });
  }
  test("the accent gradient is built from accent-solid with a 5% white top stop (1.1; 1.0 used 8%)", () => {
    for (const theme of themes) {
      expect(tokens.gradient[theme].accent).toBe("linear-gradient(180deg, color-mix(in oklch, var(--color-hz-accent-solid), white 5%), var(--color-hz-accent-solid))");
    }
  });
  test("Button accent and danger fill with the solid tokens and darken (not brighten) on hover", () => {
    const src = readFileSync("src/components/actions/Button.tsx", "utf8");
    expect(src).toMatch(/danger: "bg-hz-danger-solid text-hz-fg-on-accent[^"]*hover:brightness-9\d/);
    expect(src).toMatch(/accent: "bg-hz-accent-fill text-hz-fg-on-accent[^"]*hover:brightness-9\d/);
  });
});

describe("light AI text stops (decision 7)", () => {
  test("every sweep stop of hz-ai-shimmer is >= 4.5:1 on canvas, panel and surface in both themes", () => {
    for (const theme of themes) {
      const t = c(theme);
      for (const bg of ["canvas", "panel", "surface"]) {
        for (const k of ["fg-muted", "ai-text-1", "ai-text-2", "ai-text-3"]) expect(ratio(solid(t[k]), solid(t[bg])), `${theme} ${k} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  test("the interpolated shimmer sweep stays >= 4.5:1 between every pair of stops", () => {
    const enc = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
    const dec = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    for (const theme of themes) {
      const t = c(theme);
      const stops = ["fg-muted", "ai-text-1", "ai-text-2", "ai-text-3", "fg-muted"].map((k) => solid(t[k]));
      for (let i = 1; i < stops.length; i++) {
        for (let s = 0; s <= 20; s++) {
          const f = s / 20;
          const mix = stops[i - 1].map((v, n) => dec(enc(v) * (1 - f) + enc(stops[i][n]) * f)) as [number, number, number];
          for (const bg of ["canvas", "panel", "surface"]) expect(ratio(mix, solid(t[bg])), `${theme} ${i} ${f} ${bg}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
  test("dark ai-text stops equal the existing dark ai stops; light ones are darker", () => {
    for (const n of ["1", "2", "3"]) {
      expect(tokens.color.dark[`ai-text-${n}` as "ai-text-1"]).toBe(tokens.color.dark[`ai-${n}` as "ai-1"]);
      expect(luminance(solid(tokens.color.light[`ai-text-${n}` as "ai-text-1"]))).toBeLessThan(luminance(solid(tokens.color.light[`ai-${n}` as "ai-1"])));
    }
  });
  test("the shimmer utility uses the text stops, fills and rings keep ai-1..3", () => {
    const css = readFileSync("src/styles/utilities.css", "utf8");
    const shimmer = css.slice(css.indexOf("@utility hz-ai-shimmer"), css.indexOf("@utility hz-focus-ring"));
    expect(shimmer).toContain("--color-hz-ai-text-1");
    expect(shimmer).not.toMatch(/--color-hz-ai-[123]\b/);
    const text = css.slice(css.indexOf("@utility text-hz-ai"), css.indexOf("/* 1px gradient ring; inner"));
    expect(text).toContain("--color-hz-ai-text-3");
    expect(text).not.toMatch(/--color-hz-ai-[123]\b/);
    const fill = css.slice(css.indexOf("@utility bg-hz-ai"), css.indexOf("@utility text-hz-ai"));
    expect(fill).toContain("--color-hz-ai-1");
    expect(css.slice(css.indexOf("@utility border-hz-ai"))).toContain("--color-hz-ai-3");
  });
});

describe("focused vs unfocused selection (decision 8)", () => {
  for (const theme of themes) {
    test(`${theme}: selected differs from selected-inactive by >= 1.15:1 on panel, surface and canvas, and is neutral`, () => {
      const t = c(theme);
      for (const bg of ["canvas", "panel", "surface"]) {
        const sel = over(parseOklch(t.selected), solid(t[bg]));
        const inactive = over(parseOklch(t["selected-inactive"]), solid(t[bg]));
        expect(ratio(sel, inactive), `${theme} on ${bg}`).toBeGreaterThanOrEqual(1.15);
      }
      expect(parseOklch(t.selected).a).toBeLessThan(0.3);
      expect(t.selected).toMatch(/^oklch\([\d.]+% 0(\.0\d*)? 264 \/|^oklch\(100% 0 0 \//);
    });
  }
});

describe("dark elevation (decision 5)", () => {
  const LEVELS = ["canvas", "panel", "surface", "raised", "overlay", "dialog"];
  test("dark surfaces get progressively lighter, each step at least 1.05:1", () => {
    for (let i = 1; i < LEVELS.length; i++) {
      const r = ratio(solid(c("dark")[LEVELS[i - 1]]), solid(c("dark")[LEVELS[i]]));
      expect(r, `${LEVELS[i - 1]} -> ${LEVELS[i]}`).toBeGreaterThanOrEqual(1.05);
      expect(luminance(solid(c("dark")[LEVELS[i]]))).toBeGreaterThan(luminance(solid(c("dark")[LEVELS[i - 1]])));
    }
  });
  test("light surfaces never get lighter than white and dialog stays white", () => {
    expect(c("light").dialog).toBe("oklch(100% 0 0)");
  });
  test("every dark elevation shadow (1 to 4) has a top highlight that grows with the level", () => {
    const alpha = (k: "1" | "2" | "3" | "4") => {
      const m = tokens.shadow.dark[k].match(/inset 0 1px 0 oklch\(100% 0 0 \/ ([\d.]+)\)/);
      expect(m, `shadow ${k}`).not.toBeNull();
      return Number(m![1]);
    };
    const a = (["1", "2", "3", "4"] as const).map(alpha);
    for (let i = 1; i < a.length; i++) expect(a[i]).toBeGreaterThan(a[i - 1]);
  });
  test("Dialog uses the dialog surface; level colours are used by name", () => {
    expect(readFileSync("src/components/overlays/Dialog.tsx", "utf8")).toContain("bg-hz-dialog");
  });
});
