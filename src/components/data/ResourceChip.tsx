import type { HTMLAttributes, Ref } from "react";
import { cn } from "../../lib/cn";
import { DISABLED_ATTR } from "../../lib/disabled";
import type { ControlState } from "../../lib/types";
import { CAT_BG, CAT_TEXT, initials, type CatColor } from "./cat";
import { isDemo } from "../../lib/demo";

export interface ResourceChipProps extends Omit<HTMLAttributes<HTMLElement>, "onClick" | "className" | "color" | "children"> {
  name?: string;
  /** Defaults to the initials of `name`. */
  monogram?: string;
  color?: CatColor;
  avatarUrl?: string;
  /** Makes the chip a button. */
  onClick?: () => void;
  /** Renders a hover, pressed or focused look statically (mocks, docs). Clickable chips only. */
  state?: ControlState;
  /** Disables a clickable chip. */
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/* Same keycap material as secondary buttons and Kbd, so a chip next to a button reads as one family. The clickable chip
 * uses the hz-key recipe (hover tint, press) driven by attributes for static states; the static chip only takes its face. */
const BASE = "inline-flex h-6 min-w-0 max-w-full items-center gap-1.5 whitespace-nowrap rounded-full pl-0.5 pr-2 text-hz-sm text-hz-fg";
const FACE = "bg-hz-key shadow-hz-key";

/** Reference to a project, repo or service: a coloured monogram plus its name.
 *
 * @example
 * ```tsx
 * <>
 *   <ResourceChip name="billing-api" color="cat-1" />
 *   <ResourceChip name="web-console" color="cat-2" />
 *   <ResourceChip name="rate-engine" color="cat-3" />
 *   <ResourceChip name="invoice-worker" color="cat-4" />
 *   <ResourceChip name="auth-gateway" color="cat-5" />
 *   <ResourceChip name="search-index" color="cat-6" />
 *   <ResourceChip name="ledger-db" color="cat-7" />
 *   <ResourceChip name="notify-svc" color="cat-8" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/resource-chip.md}
 */
export function ResourceChip(props: ResourceChipProps) {
  const demo = isDemo(props);
  const { name = demo ? "payments-service" : "", monogram, color = "cat-2", avatarUrl, onClick, state, disabled, className, ref, ...rest } = props;
  const mark = avatarUrl ? (
    <img src={avatarUrl} alt="" className="size-5 shrink-0 rounded-hz-chip object-cover" />
  ) : (
    <span aria-hidden="true" className={cn("flex size-5 shrink-0 items-center justify-center rounded-hz-chip text-[9px] font-semibold leading-none", CAT_BG[color], CAT_TEXT[color])}>
      {monogram ?? initials(name)}
    </span>
  );
  if (onClick) {
    return (
      <button
        {...rest}
        ref={ref as Ref<HTMLButtonElement>} type="button" onClick={onClick} disabled={disabled}
        data-hz-focused={state === "focused" ? "" : undefined}
        data-hz-hover={state === "hover" ? "" : undefined}
        data-pressed={state === "pressed" ? "" : undefined}
        className={cn(BASE, "hz-key hz-focus-ring", DISABLED_ATTR, className)}
      >
        {mark}
        <span className="min-w-0 truncate">{name}</span>
      </button>
    );
  }
  return (
    <span {...rest} ref={ref} className={cn(BASE, FACE, className)}>
      {mark}
      <span className="min-w-0 truncate">{name}</span>
    </span>
  );
}
