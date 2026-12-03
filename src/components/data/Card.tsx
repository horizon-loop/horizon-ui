import type { HTMLAttributes, MouseEventHandler, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { DISABLED } from "../../lib/disabled";
import type { ControlState } from "../../lib/types";
import { isDemo } from "../../lib/demo";

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Shadow level. 0 is a hairline ring only. Default 1. */
  elevation?: 0 | 1 | 2 | 3 | 4;
  /** Hover lifts one elevation level and 1px; the card becomes focusable. */
  interactive?: boolean;
  /** Disables an interactive card. */
  disabled?: boolean;
  /** Renders a hover, pressed or focused look statically (mocks, docs). Interactive cards only. */
  state?: ControlState;
  padding?: "none" | "sm" | "md" | "lg";
  /** Free-form node above the title row (media, banner). */
  header?: ReactNode;
  /** Pass `null` to omit the default title. */
  title?: ReactNode;
  /** Pass `null` to omit the default description. */
  description?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/* Literal strings only: Tailwind must see every class spelled out. */
const SURFACE = ["bg-hz-surface", "bg-hz-surface", "bg-hz-raised", "bg-hz-overlay", "bg-hz-dialog"] as const;
const SHADOW = ["ring-1 ring-hz-line", "shadow-hz-1", "shadow-hz-2", "shadow-hz-3", "shadow-hz-4"] as const;
const LIFT = [
  "hover:shadow-hz-1 hover:-translate-y-px",
  "hover:shadow-hz-2 hover:-translate-y-px",
  "hover:shadow-hz-3 hover:-translate-y-px",
  "hover:shadow-hz-4 hover:-translate-y-px",
  "hover:shadow-hz-4 hover:-translate-y-px",
] as const;
/* Static looks for mocks: what :hover and :active produce. */
const HOVER_LOOK = ["shadow-hz-1 -translate-y-px", "shadow-hz-2 -translate-y-px", "shadow-hz-3 -translate-y-px", "shadow-hz-4 -translate-y-px", "shadow-hz-4 -translate-y-px"] as const;
const PRESSED_LOOK = "translate-y-0 opacity-90";
const PAD = { none: "p-0", sm: "p-3", md: "p-4", lg: "p-6" } as const;
const FOOTER = { none: "px-4 pt-3 pb-4", sm: "-mx-3 px-3 pt-3", md: "-mx-4 px-4 pt-3", lg: "-mx-6 px-6 pt-4" } as const;

/** A surface that groups related content. Title row, body and footer are all optional.
 *
 * @example
 * ```tsx
 * const BODY = <p className="text-hz-md text-hz-fg-muted">All 42 checks passed. Ready to deploy.</p>;
 *
 * <>
 *   {([0, 1, 2] as const).map((e) => (
 *     <Card key={e} elevation={e} title={`Elevation ${e}`} description={e === 0 ? "Hairline ring only" : "Soft shadow"}>{BODY}</Card>
 *   ))}
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/card.md}
 */
export function Card(props: CardProps) {
  const demo = isDemo(props, ["interactive"]);
  const {
    elevation = 1, interactive, padding = "md", header, title = demo ? "Build #1284" : undefined, description = demo ? "main · 2m 14s" : undefined, actions, footer,
    children = demo ? <p className="text-hz-md text-hz-fg-muted">All 42 checks passed. Ready to deploy.</p> : undefined,
    disabled, state, className, ref, onClick, onKeyDown, ...rest
  } = props;
  /* A card with actions cannot be one big button (buttons would nest): its title becomes a button stretched over the
   * whole card and the actions sit above it. */
  const stretched = !!interactive && actions != null && !!title;
  const root = !!interactive && actions == null;
  return (
    <div
      ref={ref}
      role={root ? "button" : undefined}
      tabIndex={root && !disabled ? 0 : undefined}
      aria-disabled={interactive && disabled ? true : undefined}
      data-hz-focused={interactive && state === "focused" ? "" : undefined}
      onClick={root && !disabled ? onClick : undefined}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (root && !disabled && onClick && e.target === e.currentTarget && !e.defaultPrevented && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          e.currentTarget.click();
        }
      }}
      className={cn(
        "relative flex flex-col gap-3 rounded-hz-card text-hz-fg",
        SURFACE[elevation], SHADOW[elevation], PAD[padding],
        interactive && cn("hz-transition", disabled ? DISABLED : cn("cursor-pointer", LIFT[elevation])),
        interactive && "hz-focus-ring has-[[data-card-title]:focus-visible]:outline-hz-focus-ring",
        interactive && state === "hover" && HOVER_LOOK[elevation],
        interactive && state === "pressed" && PRESSED_LOOK,
        className,
      )}
      {...rest}
    >
      {header}
      {(title || description || actions) && (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <div className="truncate text-hz-md font-semibold text-hz-fg">
                {stretched ? (
                  <button
                    type="button" data-card-title="" disabled={disabled} onClick={onClick as unknown as MouseEventHandler<HTMLButtonElement> | undefined}
                    className="max-w-full truncate text-left outline-none after:absolute after:inset-0 after:rounded-hz-card disabled:cursor-not-allowed"
                  >{title}</button>
                ) : title}
              </div>
            )}
            {description && <div className="truncate text-hz-sm text-hz-fg-muted">{description}</div>}
          </div>
          {actions && <div className={cn("flex shrink-0 items-center gap-1", stretched && "relative z-10")}>{actions}</div>}
        </div>
      )}
      {children}
      {footer && <div className={cn("hz-hairline-t mt-1 text-hz-sm text-hz-fg-muted", FOOTER[padding])}>{footer}</div>}
    </div>
  );
}
