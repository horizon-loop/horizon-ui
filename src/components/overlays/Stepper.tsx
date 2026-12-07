import { useId, useRef } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { STEP_STATUS_TEXT } from "../../lib/stepStatus";
import { VisuallyHidden } from "../foundations/VisuallyHidden";
import { Button } from "../actions/Button";
import { STEP_LABEL, STEP_NODE, StepConnector } from "../feedback/ProgressSteps";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export interface StepperStep { id: string; label: ReactNode; description?: ReactNode }
export interface StepperProps {
  /** Default: Connect repository, Configure agent, Review permissions, Launch. */
  steps?: StepperStep[];
  /** Index of the current step (controlled / uncontrolled). Default 1. */
  current?: number;
  defaultCurrent?: number;
  /** The new step, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onCurrentChange?: (i: number, details: ChangeDetails) => void;
  /** Called when the Finish button on the last step is pressed. */
  onFinish?: () => void;
  /** Content of the current step. */
  children?: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

export const DEFAULT_STEPS: StepperStep[] = [
  { id: "repo", label: "Connect repository", description: "Pick where the code lives" },
  { id: "agent", label: "Configure agent", description: "Model and instructions" },
  { id: "permissions", label: "Review permissions", description: "What Apollo may touch" },
  { id: "launch", label: "Launch", description: "Start the first run" },
];

type Status = "done" | "active" | "pending";

/** A numbered wizard: done steps show a check, the current step wears the accent ring, connectors fill as you advance.
 *
 * @example
 * ```tsx
 * <Stepper />
 * ```
 * @see {@link https://horizonui.dev/docs/components/stepper.md}
 */
export function Stepper(props: StepperProps) {
  const demo = isDemo(props);
  const { steps = demo ? DEFAULT_STEPS : [], current, defaultCurrent = demo ? 1 : 0, onCurrentChange, onFinish, children, className, ref } = props;
  const [value, setValue] = useControllable<number>({ value: current, defaultValue: defaultCurrent, onChange: onCurrentChange });
  const uid = useId();
  const last = steps.length - 1;
  const index = Math.min(Math.max(0, value), Math.max(0, last));
  const status = (i: number): Status => (i < index ? "done" : i === index ? "active" : "pending");
  const self = useRef<HTMLDivElement>(null);
  useAgentNode(() => ({ kind: "Stepper", element: self, label: "Steps", state: { current: index }, set: setValue, items: steps.map((s, i) => ({ value: String(i), label: s.label })), extra: { last, onFinish } }));
  const body = children ?? <p className="text-hz-md text-hz-fg-muted">{steps[index]?.description ?? `Step ${index + 1} of ${steps.length}`}</p>;
  return (
    <div ref={setRefs(self, ref)} className={cn("flex flex-col gap-5", className)}>
      <ol className="flex items-start">
        {steps.map((s, i) => {
          const st = status(i);
          return (
            <li key={s.id} aria-current={st === "active" ? "step" : undefined} className={cn("flex flex-col", i === last ? "flex-none" : "flex-1")}>
              <div className="flex items-center">
                <button
                  type="button"
                  disabled={i > index}
                  onClick={() => setValue(i)}
                  aria-labelledby={`${uid}-${i}`}
                  className="flex min-w-0 items-center rounded-full hz-focus-ring disabled:cursor-default"
                >
                  <span aria-hidden="true" className={cn("grid size-6 shrink-0 place-items-center rounded-full text-hz-xs font-medium hz-tabular", STEP_NODE[st])}>
                    {st === "done" ? <Icons.Check className="size-3.5" /> : i + 1}
                  </span>
                </button>
                {i < last && <StepConnector vertical={false} filled={st === "done"} />}
              </div>
              <div className="mt-2 min-w-0 pr-2 text-hz-sm">
                <div id={`${uid}-${i}`} className={STEP_LABEL[st]}>{s.label}{st === "done" && <VisuallyHidden>, {STEP_STATUS_TEXT.done}</VisuallyHidden>}</div>
                {s.description && <div className="text-hz-xs text-hz-fg-subtle">{s.description}</div>}
              </div>
            </li>
          );
        })}
      </ol>
      <div key={index} className="hz-animate-slide-up rounded-hz-card bg-hz-hover-2 p-4">{body}</div>
      <div className="flex items-center justify-between">
        <Button variant="ghost" disabled={index <= 0} onClick={() => setValue(index - 1)}>Back</Button>
        {index < last ? (
          <Button variant="primary" onClick={() => setValue(index + 1)}>Next</Button>
        ) : (
          <Button variant="primary" onClick={onFinish}>Finish</Button>
        )}
      </div>
    </div>
  );
}
