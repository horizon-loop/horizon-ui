import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { Tooltip } from "../overlays/Tooltip";
import { Button, type ButtonProps } from "./Button";
import { SELECTED_GHOST } from "./selected";
import type { ControlSize } from "../../lib/types";
import { isDemo } from "../../lib/demo";
import { useRef } from "react";
import { setRefs } from "../../lib/setRefs";
import { AgentPart, useAgentNode } from "../../lib/useAgentNode";

export interface IconButtonProps extends Omit<ButtonProps, "leading" | "trailing" | "fullWidth" | "children" | "variant"> {
  icon?: React.ReactNode;
  /** Accessible name and tooltip text. */
  label?: string;
  /** Persistent toggled-on look; sets `aria-pressed`. */
  selected?: boolean;
  variant?: "ghost" | "secondary" | "ai";
  /** Set false to skip the tooltip (when the button is already a Tooltip trigger). */
  tooltip?: boolean;
}

const SQUARE: Record<ControlSize, string> = {
  sm: "w-hz-control-sm px-0",
  md: "w-hz-control-md px-0",
  lg: "w-hz-control-lg px-0",
};

/* Keycap (secondary) selected needs no classes: hz-key matches [aria-pressed="true"] (ruling R20).
 * Ghost is not a keycap, so it is sunken explicitly (selected.ts). */
const SELECTED_AI = "ring-2 ring-hz-ai-2 ring-offset-1 ring-offset-hz-surface";

/** Square icon-only button with an accessible name and a tooltip. Needs HorizonProvider (it owns the Tooltip.Provider).
 *
 * @example
 * ```tsx
 * <>
 *   <IconButton icon={<Icons.Settings />} label="Settings" />
 *   <IconButton icon={<Icons.Play />} label="Run" variant="secondary" />
 *   <IconButton icon={<Icons.Sparkles />} label="Ask Apollo" variant="ai" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/icon-button.md}
 */
export function IconButton(props: IconButtonProps) {
  const demo = isDemo(props);
  const {
    icon = demo ? <Icons.Settings /> : undefined,
    label = demo ? "Settings" : undefined,
    selected,
    variant = "ghost",
    size = "md",
    loading,
    tooltip = true,
    className,
    ref,
    ...rest
  } = props;
  const self = useRef<HTMLButtonElement>(null);
  useAgentNode(() => ({
    kind: "IconButton", element: self, disabled: !!rest.disabled || !!loading,
    actions: { press: () => self.current?.click() },
  }));
  const button = (
    <Button
      ref={setRefs(self, ref)}
      variant={variant}
      size={size}
      loading={loading}
      aria-label={label}
      aria-pressed={selected}
      className={cn("rounded-hz-control", SQUARE[size], selected && variant === "ghost" && SELECTED_GHOST, selected && variant === "ai" && SELECTED_AI, className)}
      {...rest}
    >
      {loading ? null : icon}
    </Button>
  );
  // The inner Button is this IconButton's part: only the IconButton registers with an agent bridge.
  return (
    <AgentPart.Provider value>
      {!tooltip || !label ? button : (
        <Tooltip content={label} shortcut={[]} side="bottom">
          {button}
        </Tooltip>
      )}
    </AgentPart.Provider>
  );
}
