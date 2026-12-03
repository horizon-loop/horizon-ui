import type { ReactNode, Ref } from "react";
import { Collapsible as RCollapsible } from "radix-ui";
import { cn } from "../../lib/cn";
import { formatDuration } from "../../lib/formatDuration";
import type { Language } from "../../lib/highlight";
import { TONE_FG } from "../../lib/tone";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { Spinner } from "../actions/Spinner";
import { Badge } from "../data/Badge";
import { CodeBlock } from "./CodeBlock";
import { DEMO_TOOL_CALLS } from "./fixtures";
import type { ToolRunData } from "./types";
import { isDemo } from "../../lib/demo";

type Status = ToolRunData["status"];

/* Literal maps only: Tailwind must see every class spelled out. */
const TOOL_ICON: Record<string, ReactNode> = {
  read_file: <Icons.FileText />, edit_file: <Icons.Edit />, bash: <Icons.Terminal />, search: <Icons.Search />, web: <Icons.Globe />,
};
const STATUS_TEXT: Record<Status, string> = { pending: "Queued", running: "Running", success: "Done", error: "Failed", denied: "Denied" };
const RESULT_LANGUAGE: Record<NonNullable<ToolRunData["resultKind"]>, Language> = { text: "plain", code: "kotlin", diff: "diff", json: "json" };

function StatusMark({ status }: { status: Status }) {
  if (status === "running") return <Spinner tone="ai" size={12} />;
  if (status === "success") return <Icons.Check aria-hidden="true" className={cn("size-3.5", TONE_FG.success)} />;
  if (status === "error") return <Icons.Error aria-hidden="true" className={cn("size-3.5", TONE_FG.danger)} />;
  if (status === "denied") return <Icons.Ban aria-hidden="true" className={cn("size-3.5", TONE_FG.neutral)} />;
  return <span aria-hidden="true" className="size-1.5 rounded-full bg-hz-fg-subtle" />;
}

const show = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));

function ResultBlock({ result, kind }: { result: string; kind: NonNullable<ToolRunData["resultKind"]> }) {
  return <CodeBlock code={result} language={RESULT_LANGUAGE[kind]} variant={kind === "diff" ? "diff" : "code"} maxHeight={240} label="Result" />;
}

export interface ToolRunProps {
  call?: ToolRunData;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * One tool call as a raised keycap row: tool icon, title, status and duration. Opening it shows the arguments and the result.
 *
 * @example
 * ```tsx
 * const STATES = [
 *   { id: "p", tool: "search", title: "Search for defaultRate", status: "pending" as const },
 *   { id: "r", tool: "web", title: "Fetch the rate table notes", status: "running" as const },
 *   { id: "s", tool: "read_file", title: "Read RateTable.kt", status: "success" as const, durationMs: 90 },
 *   { id: "e", tool: "bash", title: "./build test --only InvoiceServiceTest", status: "error" as const, durationMs: 5100 },
 *   { id: "d", tool: "edit_file", title: "Edit LedgerExport.kt", status: "denied" as const },
 * ];
 *
 * <>{STATES.map((c) => <ToolRun key={c.id} call={c} />)}</>
 * ```
 * @see {@link https://horizonui.dev/docs/components/tool-run.md}
 */
export function ToolRun(props: ToolRunProps) {
  const demo = isDemo(props, ["open", "defaultOpen"]);
  const call = props.call ?? (demo ? DEMO_TOOL_CALLS[0] : undefined);
  if (!call) return null;
  return <ToolRunView {...props} call={call} />;
}

function ToolRunView({ call, open, defaultOpen = false, onOpenChange, className, ref }: ToolRunProps & { call: ToolRunData }) {
  const [isOpen, setOpen] = useControllable<boolean>({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const { tool, title, args, result, resultKind = "text", status, durationMs, error } = call;
  const entries = args ? Object.entries(args) : [];
  return (
    <RCollapsible.Root ref={ref} open={isOpen} onOpenChange={setOpen} data-status={status} className={cn("flex flex-col gap-1.5 font-hz-sans", className)}>
      <RCollapsible.Trigger className="hz-key group flex h-9 w-full min-w-0 items-center gap-2 rounded-hz-key px-2.5 text-left text-hz-base text-hz-fg hz-focus-ring">
        <span aria-hidden="true" className="flex shrink-0 text-hz-fg-muted [&_svg]:size-4">{TOOL_ICON[tool] ?? <Icons.Tool />}</span>
        <span className={cn("min-w-0 flex-1 truncate", status === "running" && "hz-ai-shimmer")}>{title ?? tool}</span>
        <StatusMark status={status} />
        <span className="sr-only">{STATUS_TEXT[status]}</span>
        {durationMs !== undefined && <span className="shrink-0 text-hz-sm text-hz-fg-subtle hz-tabular">{formatDuration(durationMs)}</span>}
        <Icons.ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-hz-fg-subtle hz-transition group-data-[state=open]:rotate-90" />
      </RCollapsible.Trigger>
      <RCollapsible.Content className="hz-collapsible-motion">
        <div className="flex flex-col gap-2.5 px-1 pb-1 pt-1">
          {entries.length > 0 && (
            <section aria-label="Arguments" className="flex flex-col gap-1">
              <h4 className="hz-caps text-hz-xs text-hz-fg-subtle">Args</h4>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 font-hz-mono text-hz-sm">
                {entries.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-hz-fg-muted">{k}</dt>
                    <dd className="break-all text-hz-fg">{show(v)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {error && <p className={"rounded-hz-field bg-hz-danger-tint px-3 py-2 text-hz-sm text-hz-danger-fg"}>{error}</p>}
          {result != null && result !== "" && (
            <section aria-label="Output" className="flex flex-col gap-1">
              <h4 className="hz-caps text-hz-xs text-hz-fg-subtle">Result</h4>
              <ResultBlock result={result} kind={resultKind} />
            </section>
          )}
          {entries.length === 0 && !error && !result && <p className="text-hz-sm text-hz-fg-muted">No details.</p>}
        </div>
      </RCollapsible.Content>
    </RCollapsible.Root>
  );
}

export interface ToolRunGroupProps {
  calls?: ToolRunData[];
  /** Open by default while any call is still pending or running. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** "Used N tools" summary chip that opens to the list of ToolRun rows. Stays open while a call is in flight.
 *
 * @example
 * ```tsx
 * <ToolRunGroup />
 * ```
 * @see {@link https://horizonui.dev/docs/components/tool-run-group.md}
 */
export function ToolRunGroup(props: ToolRunGroupProps) {
  const demo = isDemo(props, ["open", "defaultOpen"]);
  const { calls = demo ? DEMO_TOOL_CALLS : [], open, defaultOpen, onOpenChange, className, ref } = props;
  const active = calls.filter((c) => c.status === "running" || c.status === "pending").length;
  const failed = calls.filter((c) => c.status === "error").length;
  const [isOpen, setOpen] = useControllable<boolean>({ value: open, defaultValue: defaultOpen ?? active > 0, onChange: onOpenChange });
  return (
    <RCollapsible.Root ref={ref} open={isOpen} onOpenChange={setOpen} className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex flex-wrap items-center gap-1.5">
        <RCollapsible.Trigger className="hz-key group inline-flex h-7 items-center gap-1.5 rounded-full pl-2.5 pr-2 text-hz-sm font-medium text-hz-fg hz-focus-ring">
          <Icons.Tool aria-hidden="true" className="size-3.5 text-hz-fg-muted" />
          Used {calls.length} {calls.length === 1 ? "tool" : "tools"}
          <Icons.ChevronRight aria-hidden="true" className="size-3.5 text-hz-fg-subtle hz-transition group-data-[state=open]:rotate-90" />
        </RCollapsible.Trigger>
        {active > 0 && <Badge tone="ai" size="sm">{active} in progress</Badge>}
        {failed > 0 && <Badge tone="danger" size="sm">{failed} failed</Badge>}
      </div>
      <RCollapsible.Content className="hz-collapsible-motion">
        <ul aria-label="Tool calls" className="flex flex-col gap-1.5 pt-0.5">
          {calls.map((c) => <li key={c.id}><ToolRun call={c} /></li>)}
        </ul>
      </RCollapsible.Content>
    </RCollapsible.Root>
  );
}
