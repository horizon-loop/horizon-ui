import { existsSync, readFileSync } from "node:fs";
import { TONE_TINT, TONE_FG, TONE_TEXT, TONE_FILL, TONE_STROKE, TONE_RING, FILL_TEXT, toneIcon } from "../../src/lib/tone";
import * as cat from "../../src/components/data/cat";

const TONES = ["neutral", "accent", "success", "warning", "danger", "info", "ai"] as const;

test("every tone map covers all seven tones with literal class strings", () => {
  for (const map of [TONE_TINT, TONE_FG, TONE_TEXT, TONE_FILL, TONE_STROKE, TONE_RING, FILL_TEXT]) {
    expect(Object.keys(map).sort()).toEqual([...TONES].sort());
    for (const v of Object.values(map)) expect(v).toMatch(/^[a-z0-9:/\-. [\]]+$/);
  }
});

test("R48/R49/R53 values are kept", () => {
  expect(FILL_TEXT.accent).toBe("text-hz-on-fill");
  expect(FILL_TEXT.ai).toBe("text-hz-on-fill");
  expect(FILL_TEXT.neutral).toBe("text-hz-on-ink");
  expect(TONE_TINT.ai).toBe("bg-hz-ai-2/10 text-hz-fg");
  expect(TONE_FG.ai).toBe("text-hz-fg"); // R100: ink text, the hue goes on the icon
});

test("neutral soft text is muted everywhere", () => {
  expect(TONE_TINT.neutral).toContain("text-hz-fg-muted");
  expect(TONE_FG.neutral).toBe("text-hz-fg-muted");
});

test("toneIcon returns an element for every tone", () => {
  for (const t of TONES) expect(toneIcon(t)).toBeTruthy();
});

test("categorical module no longer owns status fill text, and the feedback duplicate is gone", () => {
  expect("FILL_TEXT" in cat).toBe(false);
  expect("AI_TEXT" in cat).toBe(false);
  expect(existsSync("src/components/feedback/tone.tsx")).toBe(false);
});

test.each(["data/Badge", "data/DeltaPill", "feedback/Banner", "feedback/InlineAlert", "feedback/Toast", "data/StatusDot", "data/Sparkline", "feedback/Progress", "feedback/Loader", "data/Counter"])(
  "%s takes its tone classes from lib/tone",
  (f) => {
    expect(readFileSync(`src/components/${f}.tsx`, "utf8")).toContain("lib/tone");
  },
);
