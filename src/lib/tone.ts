import { createElement } from "react";
import * as Icons from "../icons/index";
import type { Tone } from "./types";

/* One tone vocabulary for every status-coloured component (ruling R58). Literal maps: Tailwind must see every class
 * spelled out. Neutral reads as muted ink on a soft surface and as `ink` when solid; ai uses the R53 tint with body
 * text (spec line 26 reserves blue) and shows its blue only on icons and strokes. */

/** Soft tinted surface plus its text (Badge soft, Banner, InlineAlert, Counter neutral). */
export const TONE_TINT: Record<Tone, string> = {
  neutral: "bg-hz-hover-2 text-hz-fg-muted",
  accent: "bg-hz-accent-tint text-hz-accent-fg",
  success: "bg-hz-success-tint text-hz-success-fg",
  warning: "bg-hz-warning-tint text-hz-warning-fg",
  danger: "bg-hz-danger-tint text-hz-danger-fg",
  info: "bg-hz-info-tint text-hz-info-fg",
  ai: "bg-hz-ai-2/10 text-hz-fg",
};

/** Foreground colour of a tone on a plain surface: icons, deltas, outline labels. */
export const TONE_FG: Record<Tone, string> = {
  neutral: "text-hz-fg-muted",
  accent: "text-hz-accent-fg",
  success: "text-hz-success-fg",
  warning: "text-hz-warning-fg",
  danger: "text-hz-danger-fg",
  info: "text-hz-info-fg",
  ai: "text-hz-fg", // body text stays ink; the AI hue goes on the icon or dot only (R100)
};

/** The saturated hue itself as a text colour (glyph and currentColor strokes, pulse rings). */
export const TONE_TEXT: Record<Tone, string> = {
  neutral: "text-hz-fg-subtle",
  accent: "text-hz-accent",
  success: "text-hz-success",
  warning: "text-hz-warning",
  danger: "text-hz-danger",
  info: "text-hz-info",
  ai: "text-hz-ai-2",
};

/** Solid fill. Neutral is `ink`. */
export const TONE_FILL: Record<Tone, string> = {
  neutral: "bg-hz-ink",
  accent: "bg-hz-accent",
  success: "bg-hz-success",
  warning: "bg-hz-warning",
  danger: "bg-hz-danger",
  info: "bg-hz-info",
  ai: "bg-hz-ai",
};

/** SVG stroke. `ai` is the single mid-gradient blue; gradient strokes are built by the component. */
export const TONE_STROKE: Record<Tone, string> = {
  neutral: "stroke-hz-ink",
  accent: "stroke-hz-accent",
  success: "stroke-hz-success",
  warning: "stroke-hz-warning",
  danger: "stroke-hz-danger",
  info: "stroke-hz-info",
  ai: "stroke-hz-ai-2",
};

/** Hairline ring around a tinted callout. */
export const TONE_RING: Record<Tone, string> = {
  neutral: "ring-hz-line",
  accent: "ring-hz-accent/25",
  success: "ring-hz-success/25",
  warning: "ring-hz-warning/25",
  danger: "ring-hz-danger/25",
  info: "ring-hz-info/25",
  ai: "ring-hz-ai-2/25",
};

/* Text on a solid fill (rulings R48, R49): the on-fill token is >= 4.5:1 on every categorical, status and AI fill
 * in both themes (white reaches 4.5:1 on none of the light fills). A theme token, never a dark: variant, so a
 * light provider nested in a dark one resolves correctly. Neutral's fill is ink, whose text is on-ink. */
export const FILL_TEXT: Record<Tone, string> = {
  neutral: "text-hz-on-ink",
  accent: "text-hz-on-fill",
  success: "text-hz-on-fill",
  warning: "text-hz-on-fill",
  danger: "text-hz-on-fill",
  info: "text-hz-on-fill",
  ai: "text-hz-on-fill",
};

/** The default glyph for a tone. */
export function toneIcon(tone: Tone) {
  switch (tone) {
    case "success": return createElement(Icons.Success);
    case "warning": return createElement(Icons.Warning);
    case "danger": return createElement(Icons.Error);
    case "ai": return createElement(Icons.Sparkles);
    default: return createElement(Icons.Info);
  }
}
