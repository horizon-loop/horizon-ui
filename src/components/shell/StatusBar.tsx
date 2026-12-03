import { useId } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { DISABLED_ATTR } from "../../lib/disabled";
import { TONE_FG, TONE_TEXT } from "../../lib/tone";
import type { Tone } from "../../lib/types";
import * as Icons from "../../icons/index";
import { Breadcrumbs } from "../overlays/Breadcrumbs";
import { Tooltip } from "../overlays/Tooltip";
import { ProgressBar } from "../feedback/Progress";
import { StatusDot } from "../data/StatusDot";
import { DEMO_STATUS } from "./fixtures";
import { isDemo } from "../../lib/demo";

export interface StatusBarItemProps {
  icon?: ReactNode;
  children?: ReactNode;
  /** Makes the item a button. */
  onClick?: () => void;
  tone?: Tone;
  tooltip?: string;
  className?: string;
  ref?: Ref<HTMLElement>;
}

const ITEM = "inline-flex h-[22px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-hz-sm [&_svg]:size-3 [&_svg]:shrink-0";
const REST = "text-hz-fg-muted";

/** One cell of the status bar. A button when `onClick` is set, otherwise static text.
 *
 * @example
 * ```tsx
 * const bar = "overflow-hidden rounded-hz-card";
 *
 * const cap = "text-hz-xs text-hz-fg-subtle";
 *
 * <>
 *   <span className={cap}>Every tone, as items in a status bar</span>
 *   <div className={bar}>
 *     <StatusBar
 *       left={<StatusBarItem>neutral</StatusBarItem>}
 *       right={(["accent", "success", "warning", "danger", "info", "ai"] as const).map((tone) => (
 *         <StatusBarItem key={tone} tone={tone}>{tone}</StatusBarItem>
 *       ))}
 *     />
 *   </div>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/status-bar-item.md}
 */
export function StatusBarItem(props: StatusBarItemProps) {
  const demo = isDemo(props);
  const { icon, children = demo ? DEMO_STATUS.encoding : undefined, onClick, tone = "neutral", tooltip, className, ref } = props;
  const color = tone === "neutral" ? REST : TONE_FG[tone];
  const inner = <>{tone === "ai" && icon ? <span className={cn("inline-flex", TONE_TEXT.ai)}>{icon}</span> : icon}{children}</>;
  // A tooltip on static text still needs a keyboard path, or sighted-keyboard users never see it.
  const item = onClick ? (
    <button ref={ref as Ref<HTMLButtonElement>} type="button" onClick={onClick} className={cn(ITEM, color, "hz-focus-ring hz-transition hover:bg-hz-hover hover:text-hz-fg", DISABLED_ATTR, className)}>{inner}</button>
  ) : (
    <span ref={ref as Ref<HTMLSpanElement>} tabIndex={tooltip ? 0 : undefined} className={cn(ITEM, color, tooltip && "hz-focus-ring", className)}>{inner}</span>
  );
  return tooltip ? <Tooltip content={tooltip} shortcut={[]} side="top">{item}</Tooltip> : item;
}

export interface StatusBarProps {
  /** Default: the breadcrumb path. */
  left?: ReactNode;
  /** Default: position, line ending, encoding, indent, branch and the Apollo status. */
  right?: ReactNode;
  /** A running task: a 120px bar and its label. Omit `value` for an indeterminate bar. */
  progress?: { label: string; value?: number };
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** Window status bar, flat on the canvas. Needs HorizonProvider.
 *
 * @example
 * ```tsx
 * const bar = "overflow-hidden rounded-hz-card";
 *
 * const cap = "text-hz-xs text-hz-fg-subtle";
 *
 * <>
 *   <span className={cap}>Path, position, line ending, encoding, indent, branch, Apollo</span>
 *   <div className={bar}><StatusBar /></div>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/status-bar.md}
 */
export function StatusBar(props: StatusBarProps) {
  const demo = isDemo(props, ["progress"]);
  const { left, right, progress, className, ref } = props;
  const labelId = useId();
  return (
    <footer ref={ref} className={cn("flex h-[30px] shrink-0 items-center gap-0.5 px-3", className)}>
      {left ?? (demo ? (
        <Breadcrumbs
          maxItems={5} size="sm"
          items={[{ label: "kotlin-service" }, { label: "billing" }, { label: "InvoiceService.kt" }]}
        />
      ) : null)}
      <span className="flex-1" />
      {/* Always mounted so the polite region exists before a task starts and its label is announced. */}
      <span role="status" className={progress ? "mr-1 inline-flex items-center gap-2 px-2 text-hz-sm text-hz-fg-muted" : "contents"}>
        {progress && (
          <>
            <ProgressBar
              size="xs" label={null} showValue={false} aria-labelledby={labelId} className="w-30"
              indeterminate={progress.value === undefined} value={progress.value}
            />
            <span id={labelId}>{progress.label}</span>
          </>
        )}
      </span>
      {right ?? (demo ? (
        <>
          <StatusBarItem className="font-hz-mono">{DEMO_STATUS.position}</StatusBarItem>
          <StatusBarItem>{DEMO_STATUS.lineEnding}</StatusBarItem>
          <StatusBarItem>{DEMO_STATUS.encoding}</StatusBarItem>
          <StatusBarItem>{DEMO_STATUS.indent}</StatusBarItem>
          <StatusBarItem icon={<Icons.GitBranch />}>{DEMO_STATUS.branch}</StatusBarItem>
          <StatusBarItem icon={<StatusDot status="idle" pulse={false} />}>{DEMO_STATUS.agent}</StatusBarItem>
        </>
      ) : null)}
    </footer>
  );
}
