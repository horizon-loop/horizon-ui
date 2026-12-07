import { useRef, type ButtonHTMLAttributes, type ReactNode, type Ref } from "react";
import { cn } from "../../lib/cn";
import { DISABLED_ATTR } from "../../lib/disabled";
import type { ControlSize, ControlState } from "../../lib/types";
import { Spinner } from "./Spinner";
import { isDemo } from "../../lib/demo";
import { setRefs } from "../../lib/setRefs";
import { useAgentNode } from "../../lib/useAgentNode";

export type ButtonVariant = "primary" | "accent" | "secondary" | "soft" | "ghost" | "danger" | "ai";

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "prefix"> {
  /** Visual weight. `secondary` is the keycap default; `ai` is reserved for actions that invoke an AI. */
  variant?: ButtonVariant;
  size?: ControlSize;
  /** Renders a hover, pressed or focused look statically (mocks, docs). */
  state?: ControlState;
  /** Shimmer and spinner, `aria-busy`/`aria-disabled`, clicks and submits ignored. Stays focusable. */
  loading?: boolean;
  /** Icon before the label. */
  leading?: ReactNode;
  /** Icon or shortcut after the label. */
  trailing?: ReactNode;
  fullWidth?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/* Literal maps only: Tailwind must see every class spelled out. */
const BASE =
  "relative inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium hz-focus-ring [&_svg]:shrink-0";

const SIZE: Record<ControlSize, string> = {
  sm: "h-hz-control-sm px-3 text-hz-sm [&_svg]:size-3.5",
  md: "h-hz-control-md px-3.5 text-hz-base [&_svg]:size-4",
  lg: "h-hz-control-lg px-[18px] text-hz-md [&_svg]:size-4",
};

/* Filled variants carry a ring, a lit top edge and a drop (shadow-hz-fill) over a vertical sheen.
 * `secondary` is a keycap: hz-key owns its transform, shadow and pressed look. */
const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-hz-ink-fill text-hz-on-ink shadow-hz-fill hz-transition active:scale-[0.97] hover:opacity-90 active:opacity-80",
  accent: "bg-hz-accent-fill text-hz-fg-on-accent shadow-hz-fill hz-transition active:scale-[0.97] hover:brightness-95 active:brightness-90",
  secondary: "hz-key text-hz-fg",
  soft: "bg-hz-hover-2 text-hz-fg hz-transition active:scale-[0.97] hover:bg-hz-pressed",
  ghost: "bg-transparent text-hz-fg-muted hz-transition active:scale-[0.97] hover:bg-hz-hover hover:text-hz-fg active:bg-hz-pressed",
  danger: "bg-hz-danger-solid text-hz-fg-on-accent shadow-hz-fill hz-transition active:scale-[0.97] hover:brightness-95 active:brightness-90",
  ai: "bg-hz-ai text-hz-fg-on-accent shadow-hz-ai-fill hz-transition active:scale-[0.97] hover:brightness-110 active:brightness-95",
};

/* Static states for mocks: the look the pseudo-class produces. `secondary` uses attributes (see below). */
const STATE: Record<Exclude<ButtonVariant, "secondary">, Record<"hover" | "pressed", string>> = {
  primary: { hover: "opacity-90", pressed: "opacity-80 scale-[0.97]" },
  accent: { hover: "brightness-95", pressed: "brightness-90 scale-[0.97]" },
  soft: { hover: "bg-hz-pressed", pressed: "bg-hz-pressed scale-[0.97]" },
  ghost: { hover: "bg-hz-hover text-hz-fg", pressed: "bg-hz-pressed text-hz-fg scale-[0.97]" },
  danger: { hover: "brightness-95", pressed: "brightness-90 scale-[0.97]" },
  ai: { hover: "brightness-110", pressed: "brightness-95 scale-[0.97]" },
};

/** The primary action control.
 *
 * @example
 * ```tsx
 * <>
 *   <Button variant="primary">Run tests</Button>
 *   <Button variant="accent">Accept</Button>
 *   <Button variant="secondary">Cancel</Button>
 *   <Button variant="soft">Skip</Button>
 *   <Button variant="ghost">Search</Button>
 *   <Button variant="danger">Delete</Button>
 *   <Button variant="ai" leading={<Icons.Sparkles />}>Ask Apollo</Button>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/button.md}
 */
export function Button(props: ButtonProps) {
  const demo = isDemo(props);
  const {
    variant = "secondary",
    size = "md",
    state,
    loading = false,
    leading,
    trailing,
    fullWidth,
    className,
    children = demo ? "Button" : undefined,
    onClick,
    ref,
    type = "button",
    ...rest
  } = props;
  const isKey = variant === "secondary";
  const staticLook = !isKey && (state === "hover" || state === "pressed") ? STATE[variant][state] : undefined;
  const hasLabel = children != null && children !== false;
  const self = useRef<HTMLButtonElement>(null);
  useAgentNode(() => ({
    kind: "Button", element: self, disabled: !!rest.disabled || loading,
    guard: variant === "danger" ? "A danger button: a person presses it." : undefined,
    actions: { press: () => self.current?.click() },
  }));
  return (
    <button
      ref={setRefs(self, ref)}
      type={type}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      data-hz-focused={state === "focused" ? "" : undefined}
      data-hz-hover={isKey && state === "hover" ? "" : undefined}
      data-pressed={isKey && state === "pressed" ? "" : undefined}
      onClick={loading ? (e) => e.preventDefault() : onClick}
      className={cn(BASE, DISABLED_ATTR, SIZE[size], VARIANT[variant], staticLook, loading && "cursor-progress", fullWidth && "w-full", className)}
      {...rest}
    >
      {loading && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] hz-animate-shimmer" />
      )}
      {loading ? <Spinner size={size === "sm" ? 12 : 14} /> : leading}
      {hasLabel && <span className="truncate">{children}</span>}
      {trailing}
    </button>
  );
}
