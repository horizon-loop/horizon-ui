import type { Ref } from "react";
import { cn } from "../../lib/cn";
import type { Tone } from "../../lib/types";
import { FILL_TEXT, TONE_FG, TONE_FILL, TONE_TEXT, TONE_TINT } from "../../lib/tone";
import { isDemo } from "../../lib/demo";

export interface BadgeProps {
  tone?: Tone;
  variant?: "solid" | "soft" | "outline";
  size?: "sm" | "md";
  icon?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

/* Tone colours come from lib/tone (ruling R58); only the outline border colour is Badge's own. Literal strings only. */
const OUTLINE_BORDER: Record<Tone, string> = {
  neutral: "border-hz-line-strong",
  accent: "border-hz-accent",
  success: "border-hz-success",
  warning: "border-hz-warning",
  danger: "border-hz-danger",
  info: "border-hz-info",
  ai: "border-hz-ai",
};
const variantClass = (tone: Tone, variant: NonNullable<BadgeProps["variant"]>) =>
  variant === "solid" ? `${TONE_FILL[tone]} ${FILL_TEXT[tone]}` : variant === "soft" ? TONE_TINT[tone] : `border ${OUTLINE_BORDER[tone]} ${TONE_FG[tone]}`;
const SIZE = { sm: "h-4 px-2 [&_svg]:size-2.5", md: "h-5.5 px-2.5 [&_svg]:size-3" } as const;

/** Small status label. `ai` tone is reserved for AI-related UI.
 *
 * @example
 * ```tsx
 * const TONES = ["neutral", "accent", "success", "warning", "danger", "info", "ai"] as const;
 *
 * const LABEL: Record<(typeof TONES)[number], string> = {
 *   neutral: "Draft", accent: "New", success: "Passed", warning: "Flaky", danger: "Failed", info: "Queued", ai: "Apollo",
 * };
 *
 * <>{TONES.map((t) => <Badge key={t} tone={t} variant="soft">{LABEL[t]}</Badge>)}</>
 * ```
 * @see {@link https://horizonui.dev/docs/components/badge.md}
 */
export function Badge(props: BadgeProps) {
  const demo = isDemo(props);
  const { tone = "accent", variant = "soft", size = "md", icon, children = demo ? "New" : undefined, className, ref } = props;
  return (
    <span
      ref={ref}
      className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full text-hz-xs font-medium", SIZE[size], variantClass(tone, variant), className)}
    >
      {tone === "ai" && variant !== "solid" && icon ? <span className={cn("inline-flex", TONE_TEXT.ai)}>{icon}</span> : icon}
      {children}
    </span>
  );
}
