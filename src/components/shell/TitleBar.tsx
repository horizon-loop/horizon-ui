import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { initials } from "../data/cat";
import { Key } from "../actions/Key";
import { IconButton } from "../actions/IconButton";
import { Groove } from "../foundations/Groove";
import { CHIP } from "./chip";
import { RunControl } from "./RunControl";
import { isDemo } from "../../lib/demo";

export interface TitleBarProps {
  project?: string;
  branch?: string;
  runWidget?: ReactNode;
  /** Replaces the default keys (Ask Apollo, Search, Settings). */
  actions?: ReactNode;
  platform?: "mac" | "windows" | "linux";
  className?: string;
  onSearch?: () => void;
  onSettings?: () => void;
  /** Called by the Ask Apollo key. */
  onAskApollo?: () => void;
  /** The agent is working: the Apollo key glows, pulses and shows a live dot. */
  aiActive?: boolean;
  /** Shows the danger Stop key at the start of the key row (stop everything). Without it the row has no Stop key; the run widget has its own. */
  onStop?: () => void;
  onProjectClick?: () => void;
  onBranchClick?: () => void;
  ref?: Ref<HTMLElement>;
}

/* Platform chrome mock: the traffic-light hues are fixed on purpose (no theme token represents them). */
const LIGHTS = ["bg-[oklch(68%_0.2_25)]", "bg-[oklch(80%_0.16_80)]", "bg-[oklch(72%_0.17_150)]"] as const;

/** Window title bar on the canvas: platform controls, project and branch chips, run widget and a row of keys. Needs HorizonProvider.
 *
 * @example
 * ```tsx
 * const cap = "text-hz-xs text-hz-fg-subtle";
 *
 * <>
 *   <span className={cap}>mac, idle</span>
 *   <TitleBar />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/title-bar.md}
 */
export function TitleBar(props: TitleBarProps) {
  const demo = isDemo(props, ["platform", "aiActive"]);
  const {
    project = demo ? "kotlin-service" : undefined, branch = demo ? "feature/rate-table" : undefined, runWidget, actions, platform = "mac", className, onSearch, onSettings, onAskApollo, aiActive, onStop, onProjectClick, onBranchClick, ref,
  } = props;
  const keys = actions ?? (
    <>
      {onStop && (
        <>
          <Key size="sm" shape="round" look="ghost" icon={<Icons.Stop />} label="Stop all" tone="danger" onClick={onStop} />
          <Groove className="h-4" />
        </>
      )}
      {/* The glow sits on a wrapper and the pulse on an overlay: the key and an animation each own a box-shadow of their own. */}
      <span data-ai-glow={aiActive ? "" : undefined} className={cn("relative inline-flex rounded-full text-hz-ai-2", aiActive && "shadow-hz-ai-glow")}>
        <Key size="sm" shape="round" look="ghost" icon={<Icons.Sparkles />} label={aiActive ? "Ask Apollo, working" : "Ask Apollo"} tone="ai" onClick={onAskApollo} state={aiActive ? "pressed" : undefined} live={aiActive ? "ai" : undefined} />
        {aiActive && <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full hz-animate-ring-pulse" />}
      </span>
      <Key size="sm" shape="round" look="ghost" icon={<Icons.Search />} label="Search" onClick={onSearch} />
      <Key size="sm" shape="round" look="ghost" icon={<Icons.Settings />} label="Settings" onClick={onSettings} />
    </>
  );
  return (
    <header ref={ref} data-platform={platform} className={cn("flex h-11 shrink-0 select-none items-center gap-1.5 px-3 text-hz-base text-hz-fg", className)}>
      {platform === "mac" && (
        <div aria-hidden="true" className="mr-3 flex gap-2">
          {LIGHTS.map((c) => <i key={c} data-traffic-light="" className={cn("size-3 rounded-full", c)} />)}
        </div>
      )}
      {project && <button type="button" onClick={onProjectClick} className={cn(CHIP, "hover:bg-hz-hover")} aria-label={`Project ${project}`}>
        <span aria-hidden="true" className="flex size-4.5 shrink-0 items-center justify-center rounded-hz-chip bg-hz-cat-2 text-[9px] font-semibold leading-none text-hz-on-fill">{initials(project)}</span>
        <span>{project}</span>
        <Icons.ChevronsUpDown aria-hidden="true" className="text-hz-fg-subtle" />
      </button>}
      {branch && <button type="button" onClick={onBranchClick} className={cn(CHIP, "text-hz-fg-muted hover:bg-hz-hover")} aria-label={`Branch ${branch}`}>
        <Icons.GitBranch aria-hidden="true" />
        <span>{branch}</span>
      </button>}
      <span className="flex-1" />
      {runWidget === undefined ? (demo ? <RunControl /> : null) : runWidget}
      {/* 1.1: docked in chrome, so no tray: ghost keys sit on the title bar. Trays are for toolbars that float over content. */}
      <div role="group" aria-label="Window actions" className="flex items-center gap-1">{keys}</div>
      {platform !== "mac" && (
        <div className="ml-1 flex items-center">
          <IconButton size="sm" icon={<Icons.WindowMinimize />} label="Minimize window" />
          <IconButton size="sm" icon={<Icons.WindowMaximize />} label="Maximize window" />
          <IconButton size="sm" icon={<Icons.WindowClose />} label="Close window" />
        </div>
      )}
    </header>
  );
}
