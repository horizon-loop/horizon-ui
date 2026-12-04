import type { Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { isDemo } from "../../lib/demo";

export interface StatusPillProps {
  status?: "ok" | "syncing" | "warning" | "error" | "ai" | "idle";
  label?: React.ReactNode;
  detail?: React.ReactNode;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

const ICON = {
  ok: { Glyph: Icons.Success, cls: "text-hz-success" },
  syncing: { Glyph: Icons.Synced, cls: "text-hz-warning hz-animate-spin [animation-duration:2.4s]" },
  warning: { Glyph: Icons.Warning, cls: "text-hz-warning" },
  error: { Glyph: Icons.Error, cls: "text-hz-danger" },
  ai: { Glyph: Icons.Sparkles, cls: "text-hz-ai-2" },
  idle: { Glyph: Icons.Circle, cls: "text-hz-fg-subtle" },
} as const;

/** Keycap status readout: icon plus a mono caps "LABEL · DETAIL".
 *
 * @example
 * ```tsx
 * <>
 *   <StatusPill status="ok" label="Synced" />
 *   <StatusPill status="syncing" label="Syncing" />
 *   <StatusPill status="warning" label="Slow network" />
 *   <StatusPill status="error" label="Sync error" />
 *   <StatusPill status="ai" label="Apollo" />
 *   <StatusPill status="idle" label="Idle" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/status-pill.md}
 */
export function StatusPill(props: StatusPillProps) {
  const demo = isDemo(props);
  const { status = "ok", label = demo ? "Synced" : undefined, detail, className, ref } = props;
  const { Glyph, cls } = ICON[status];
  return (
    <span ref={ref} className={cn("inline-flex h-[34px] min-w-0 max-w-full items-center gap-2.5 whitespace-nowrap rounded-full bg-hz-key pl-3 pr-4 shadow-hz-key", className)}>
      <Glyph size={16} strokeWidth={1.8} className={cn("shrink-0", cls)} />
      <span className={cn("hz-caps min-w-0 truncate text-[12.5px] tracking-[0.14em]", status === "ai" ? "hz-ai-shimmer" : "text-hz-fg-muted")}>
        {label}
        {detail != null && <> · {detail}</>}
      </span>
    </span>
  );
}
