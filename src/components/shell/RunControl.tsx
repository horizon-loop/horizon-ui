import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { TONE_FILL, TONE_TEXT, TONE_TINT } from "../../lib/tone";
import { useControllable } from "../../lib/useControllable";
import type { Tone } from "../../lib/types";
import * as Icons from "../../icons/index";
import { IconButton } from "../actions/IconButton";
import { ProgressBar } from "../feedback/Progress";
import { VisuallyHidden } from "../foundations/VisuallyHidden";
import { DropdownMenu } from "../overlays/DropdownMenu";
import { CHIP } from "./chip";
import type { MenuItem } from "../overlays/Menu";
import { isDemo } from "../../lib/demo";

type RunStatus = "idle" | "running" | "debugging" | "building";

export interface RunControlProps {
  /** Selected configuration. Uncontrolled when omitted. Default "InvoiceServiceTest". */
  configuration?: string;
  status?: RunStatus;
  onRun?: () => void;
  onDebug?: () => void;
  onStop?: () => void;
  configurations?: string[];
  onConfigurationChange?: (c: string) => void;
  className?: string;
  ref?: Ref<HTMLSpanElement>;
}

const DEFAULT_CONFIGURATIONS = ["InvoiceServiceTest", "RateTableTest", "Application"];
const STATUS_TONE: Record<Exclude<RunStatus, "idle">, Tone> = { running: "success", debugging: "info", building: "warning" };
const ANNOUNCE: Record<Exclude<RunStatus, "idle">, string> = { running: "Running", debugging: "Debugging", building: "Building" };
const IDLE_CHIP = "text-hz-fg hover:bg-hz-hover";
const STOP = "text-hz-danger";

/** Run configuration chip with a configuration menu and the run, debug, rerun and stop buttons. Needs HorizonProvider.
 *
 * @example
 * ```tsx
 * const cap = "text-hz-xs text-hz-fg-subtle";
 *
 * const item = { display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" } as const;
 *
 * <>
 *   {(["idle", "running", "debugging", "building"] as const).map((s) => (
 *     <div key={s} style={item}><span className={cap}>{s}</span><RunControl status={s} /></div>
 *   ))}
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/run-control.md}
 */
export function RunControl(props: RunControlProps) {
  const demo = isDemo(props, ["status"]);
  const {
    configuration, status = "idle", onRun, onDebug, onStop, configurations, onConfigurationChange, className, ref,
  } = props;
  const list = configurations ?? (demo ? DEFAULT_CONFIGURATIONS : []);
  const [current, setCurrent] = useControllable<string>({ value: configuration, defaultValue: demo ? "InvoiceServiceTest" : list[0] ?? "", onChange: onConfigurationChange });
  const all = !current || list.includes(current) ? list : [current, ...list];
  const items: MenuItem[] = [{ type: "radio", id: "configurations", value: current, options: all.map((c) => ({ value: c, label: c })), onValueChange: setCurrent }];
  // Status changes (not the first render) are announced politely; the chip name carries the current status for anyone who asks.
  const previous = useRef(status);
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    if (previous.current === status) return;
    previous.current = status;
    setAnnouncement(status === "idle" ? `${current} stopped` : `${ANNOUNCE[status]} ${current}`);
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps -- a configuration change alone is not announced
  const tone = status === "idle" ? null : STATUS_TONE[status];
  const live = status !== "idle";
  const chip = (
    <button type="button" aria-label={`${current}, ${live ? status : "configuration"}`} className={cn(CHIP, tone ? TONE_TINT[tone] : IDLE_CHIP)}>
      {tone && <span aria-hidden="true" data-status={status} className={cn("size-1.5 rounded-full hz-animate-ring-pulse", TONE_FILL[tone], TONE_TEXT[tone])} />}
      <span>{current}</span>
      <Icons.ChevronDown aria-hidden="true" className="text-hz-fg-subtle" />
    </button>
  );
  return (
    <span ref={ref} data-status={status} className={cn("inline-flex items-center gap-1", className)}>
      <span role="status"><VisuallyHidden>{announcement}</VisuallyHidden></span>
      <span className="relative inline-flex">
        <DropdownMenu trigger={chip} items={items} />
        {status === "building" && (
          <ProgressBar indeterminate size="xs" label={null} aria-label={`Building ${current}`} tone="warning" className="pointer-events-none absolute inset-x-4 bottom-0 w-auto" />
        )}
      </span>
      {live ? (
        <>
          {status !== "building" && <IconButton size="sm" icon={<Icons.Rerun />} label="Rerun" onClick={onRun} />}
          <IconButton size="sm" icon={<Icons.Stop />} label="Stop" onClick={onStop} className={STOP} />
        </>
      ) : (
        <>
          <IconButton size="sm" icon={<Icons.Play />} label="Run" onClick={onRun} />
          <IconButton size="sm" icon={<Icons.Debug />} label="Debug" onClick={onDebug} />
        </>
      )}
    </span>
  );
}
