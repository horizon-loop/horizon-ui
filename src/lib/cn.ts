import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/* Teach tailwind-merge the hz scales so `text-hz-sm` (size) and `text-hz-fg` (colour)
 * don't collide, and `shadow-hz-*` / `rounded-hz-*` / `h-hz-*` merge as their groups. */
const twMerge = extendTailwindMerge<"hz-ai-border">({
  extend: {
    // Gradient-image utilities set background-image, so they must not be merged away by (or merge away) bg colours.
    classGroups: {
      "hz-ai-border": ["border-hz-ai"],
      "bg-image": [{ bg: ["hz-key", "hz-key-hover", "hz-tray", "hz-groove", "hz-groove-h", "hz-ai", "hz-ink-fill", "hz-accent-fill", "hz-thumb"] }],
    },
    theme: {
      text: ["hz-xs", "hz-sm", "hz-base", "hz-md", "hz-lg", "hz-xl", "hz-2xl"],
      radius: ["hz-chip", "hz-control", "hz-field", "hz-key", "hz-card", "hz-tray", "hz-window"],
      shadow: ["hz-1", "hz-2", "hz-3", "hz-4", "hz-btn", "hz-inset", "hz-hi", "hz-key", "hz-key-down", "hz-tray", "hz-well", "hz-ai-glow", "hz-focus", "hz-fill", "hz-thumb"],
      spacing: ["hz-control-sm", "hz-control-md", "hz-control-lg", "hz-field", "hz-field-lg", "hz-key-sm", "hz-key", "hz-row", "hz-list-row", "hz-palette-row"],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
export type { ClassValue };
