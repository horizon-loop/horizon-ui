import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { STEP_STATUS_TEXT } from "../../lib/stepStatus";
import { Spinner } from "../actions/Spinner";
import { VisuallyHidden } from "../foundations/VisuallyHidden";
import { isDemo } from "../../lib/demo";

export interface ProgressStep { id: string; label: ReactNode; description?: ReactNode; status: "done" | "active" | "pending" | "error" }
export interface ProgressStepsProps {
  steps?: ProgressStep[];
  orientation?: "horizontal" | "vertical";
  className?: string;
  ref?: Ref<HTMLOListElement>;
}

const DEFAULT_STEPS: ProgressStep[] = [
  { id: "deps", label: "Resolve dependencies", status: "done" },
  { id: "compile", label: "Compile", status: "done" },
  { id: "test", label: "Run tests", status: "active" },
  { id: "package", label: "Package", status: "pending" },
];

/** Node and label treatments, shared with Stepper so a wizard's current step looks like a running task's active step. */
export const STEP_NODE: Record<ProgressStep["status"], string> = {
  done: "bg-hz-success text-hz-on-fill",
  active: "bg-hz-surface text-hz-accent ring-2 ring-hz-accent",
  pending: "bg-hz-surface text-hz-fg-subtle ring-1 ring-hz-line-strong",
  error: "bg-hz-danger text-hz-on-fill",
};
export const STEP_LABEL: Record<ProgressStep["status"], string> = {
  done: "text-hz-fg",
  active: "font-medium text-hz-fg",
  pending: "text-hz-fg-muted",
  error: "font-medium text-hz-danger-fg",
};

function Node({ step, index }: { step: ProgressStep; index: number }) {
  return (
    <span aria-hidden="true" className={cn("grid size-6 shrink-0 place-items-center rounded-full text-hz-xs font-medium hz-tabular", STEP_NODE[step.status])}>
      {step.status === "done" ? <Icons.Check className="size-3.5" />
        : step.status === "error" ? <Icons.Close className="size-3.5" />
        : step.status === "active" ? <Spinner size={14} tone="accent" />
        : index + 1}
    </span>
  );
}

/** A connector whose fill grows (width or height transition) once its step is done. */
export function StepConnector({ filled, vertical }: { filled: boolean; vertical: boolean }) {
  return (
    <span aria-hidden="true" className={cn("overflow-hidden rounded-full bg-hz-line-strong", vertical ? "mt-1 min-h-4 w-0.5 flex-1" : "mx-2 h-0.5 flex-1")}>
      <span
        className="block rounded-full bg-hz-success"
        style={vertical
          ? { width: "100%", height: filled ? "100%" : "0%", transition: "height 260ms var(--hz-ease-out)" }
          : { height: "100%", width: filled ? "100%" : "0%", transition: "width 260ms var(--hz-ease-out)" }}
      />
    </span>
  );
}

/** Ordered build/task steps joined by connectors. The active step shows a spinner.
 *
 * @example
 * ```tsx
 * <ProgressSteps />
 * ```
 * @see {@link https://horizonui.dev/docs/components/progress-steps.md}
 */
export function ProgressSteps(props: ProgressStepsProps) {
  const demo = isDemo(props);
  const { steps = demo ? DEFAULT_STEPS : [], orientation = "horizontal", className, ref } = props;
  const vertical = orientation === "vertical";
  return (
    <ol ref={ref} className={cn("flex", vertical ? "flex-col" : "items-start", className)}>
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        const text = (
          <div className={cn("min-w-0 text-hz-sm", vertical ? "pb-4" : "mt-2 pr-2")}>
            <div className={STEP_LABEL[s.status]}>{s.label}<VisuallyHidden> ({STEP_STATUS_TEXT[s.status]})</VisuallyHidden></div>
            {s.description && <div className="text-hz-xs text-hz-fg-subtle">{s.description}</div>}
          </div>
        );
        return vertical ? (
          <li key={s.id} aria-current={s.status === "active" ? "step" : undefined} className="flex gap-3">
            <div className="flex flex-col items-center">
              <Node step={s} index={i} />
              {!last && <StepConnector vertical filled={s.status === "done"} />}
            </div>
            {text}
          </li>
        ) : (
          <li key={s.id} aria-current={s.status === "active" ? "step" : undefined} className={cn("flex flex-col", last ? "flex-none" : "flex-1")}>
            <div className="flex items-center">
              <Node step={s} index={i} />
              {!last && <StepConnector vertical={false} filled={s.status === "done"} />}
            </div>
            {text}
          </li>
        );
      })}
    </ol>
  );
}
