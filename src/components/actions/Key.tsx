import { Toggle, Toolbar } from "radix-ui";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import type { ControlState } from "../../lib/types";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { DISABLED_ATTR } from "../../lib/disabled";
import { Tooltip } from "../overlays/Tooltip";
import { useToolbar } from "./toolbarContext";
import { isDemo } from "../../lib/demo";

export interface KeyProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon?: ReactNode;
  /** Accessible name and tooltip text. */
  label?: string;
  /** Toggle key when any of `pressed`, `defaultPressed` or `onPressedChange` is set. */
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (v: boolean) => void;
  /** Pulsing live dot, top right. `"ai"` colours it with the AI gradient. */
  live?: boolean | "ai";
  size?: "sm" | "md";
  /** Default: `"round"` inside a Toolbar, else `"square"`. */
  shape?: "square" | "round";
  /** `"raised"`: a keycap; pressed and toggled-on keys sink. `"ghost"`: no surface at rest, hover and press tint in
   * place, a toggled-on key is raised (the SegmentedControl thumb's look). Default: `"ghost"` inside a Toolbar, else `"raised"`. */
  look?: "raised" | "ghost";
  tone?: "default" | "ai" | "danger";
  /** Renders a hover, pressed or focused look statically (mocks, docs). */
  state?: ControlState;
  ref?: Ref<HTMLButtonElement>;
}

/* Literal maps only: Tailwind must see every class spelled out. The pressed and hover looks come from the
 * hz-key / hz-key-ghost attribute selectors (ruling R20); no key-down classes here. */
const SIZE = {
  sm: "h-hz-key-sm w-hz-key-sm [&_svg]:size-[15px]",
  md: "h-hz-key w-hz-key [&_svg]:size-[18px]",
} as const;
const SHAPE = { square: "rounded-hz-key", round: "rounded-full" } as const;
const LOOK = { raised: "hz-key", ghost: "hz-key-ghost" } as const;
const TONE = { default: "text-hz-fg", ai: "text-hz-ai-2", danger: "text-hz-danger" } as const;

/** The tactile toolbar key: a keycap (or, in a toolbar, a ghost key) with an icon, a tooltip and an optional live dot. Needs HorizonProvider (it owns the Tooltip.Provider).
 *
 * @example
 * ```tsx
 * <Toolbar aria-label="Run controls" className="gap-1.5">
 *   <Key label="Ask Apollo" icon={<Icons.Sparkles />} tone="ai" live="ai" defaultPressed />
 *   <Key label="Run" icon={<Icons.Play />} />
 *   <Key label="Debug" icon={<Icons.Debug />} />
 *   <Key label="Stop" icon={<Icons.Stop />} tone="danger" />
 * </Toolbar>
 * ```
 * @see {@link https://horizonui.dev/docs/components/key.md}
 */
export function Key(props: KeyProps) {
  const demo = isDemo(props);
  const {
    icon = demo ? <Icons.Pointer /> : undefined,
    label = demo ? "Select" : undefined,
    pressed,
    defaultPressed,
    onPressedChange,
    live,
    size: sizeProp,
    shape: shapeProp,
    look: lookProp,
    tone = "default",
    state,
    className,
    ref,
    type = "button",
    ...rest
  } = props;
  const toolbar = useToolbar();
  const size = sizeProp ?? toolbar.size;
  const shape = shapeProp ?? toolbar.shape;
  const look = lookProp ?? toolbar.look;
  const isToggle = pressed !== undefined || defaultPressed !== undefined || onPressedChange !== undefined;
  const [on, setOn] = useControllable<boolean>({ value: pressed, defaultValue: defaultPressed ?? false, onChange: onPressedChange });
  const isPressed = isToggle ? on : state === "pressed";
  const common = {
    ref,
    "aria-label": label,
    "data-pressed": isPressed ? "" : undefined,
    "data-hz-hover": state === "hover" ? "" : undefined,
    "data-hz-focused": state === "focused" ? "" : undefined,
    className: cn(LOOK[look], "relative inline-flex shrink-0 select-none items-center justify-center hz-focus-ring", DISABLED_ATTR, SIZE[size], SHAPE[shape], TONE[tone], className),
    ...rest,
  };
  const dot = live ? (
    <span aria-hidden="true" className={cn(live === "ai" ? "hz-live-dot-ai" : "hz-live-dot", "absolute right-1 top-1")} />
  ) : null;
  const button = isToggle ? (
    <Toggle.Root pressed={on} onPressedChange={setOn} type={type} {...common}>{icon}{dot}</Toggle.Root>
  ) : (
    <button type={type} {...common}>{icon}{dot}</button>
  );
  return (
    <Tooltip content={label} shortcut={[]} side="bottom">
      {toolbar.inToolbar ? <Toolbar.Button asChild disabled={rest.disabled}>{button}</Toolbar.Button> : button}
    </Tooltip>
  );
}
