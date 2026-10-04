import { RadioGroup as RRadioGroup } from "radix-ui";
import { useId } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { Badge } from "../data/Badge";
import { Card } from "../data/Card";
import { DEMO_DECISIONS } from "./fixtures";
import { isDemo } from "../../lib/demo";

export interface DecisionOption { id: string; title: string; description: string; pros?: string[]; cons?: string[]; recommended?: boolean; effort?: "low" | "medium" | "high" }
export interface DecisionCardProps {
  options?: DecisionOption[];
  /** The selected option id. Controlled when set. Without it the recommended option starts selected. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  onConfirm?: (id: string) => void;
  title?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const EFFORT: Record<NonNullable<DecisionOption["effort"]>, string> = { low: "Low effort", medium: "Medium effort", high: "High effort" };
/* Selection is neutral ink (spec line 26); the AI gradient ring marks only the recommendation. */
const OPTION_BASE = "relative flex items-start gap-3 rounded-hz-card bg-hz-surface p-3.5 hz-transition has-[[data-state=checked]]:-translate-y-px has-[[data-state=checked]]:shadow-hz-3";
const OPTION_PLAIN = "ring-1 ring-hz-line shadow-hz-1 has-[[data-state=checked]]:ring-hz-fg/60";
const OPTION_RECOMMENDED = "hz-ai-ring shadow-hz-1";

/** A choice for the user to make: radio cards with pros and cons, the recommended one marked, and a Confirm button. */
export function DecisionCard(props: DecisionCardProps) {
  const demo = isDemo(props);
  const { options = demo ? DEMO_DECISIONS : [], value, defaultValue, onValueChange, onConfirm, title = demo ? "How should I fix the flaky test?" : undefined, className, ref } = props;
  const uid = useId();
  const [current, setCurrent] = useControllable<string>({
    value, defaultValue: defaultValue ?? options.find((o) => o.recommended)?.id ?? options[0]?.id ?? "", onChange: onValueChange,
  });
  return (
    <Card
      ref={ref} description={null} className={cn("font-hz-sans", className)}
      title={<span className="flex items-center gap-1.5"><Icons.Sparkles aria-hidden="true" className="size-4 text-hz-ai-2" /><span id={`${uid}-title`} role="heading" aria-level={3}>{title}</span></span>}
    >
      <RRadioGroup.Root value={current} onValueChange={setCurrent} aria-labelledby={`${uid}-title`} className="flex flex-col gap-2.5">
        {options.map((o) => {
          const selected = current === o.id;
          const pid = `${uid}-${o.id}`;
          return (
            <div key={o.id} data-option-id={o.id} className={cn(OPTION_BASE, o.recommended ? OPTION_RECOMMENDED : OPTION_PLAIN)}>
              <RRadioGroup.Item
                value={o.id} aria-labelledby={`${pid}-title`} aria-describedby={`${o.recommended || o.effort ? `${pid}-meta ` : ""}${pid}-desc${o.pros || o.cons ? ` ${pid}-notes` : ""}`}
                className="absolute inset-0 cursor-pointer rounded-hz-card hz-focus-ring"
              />
              <span aria-hidden="true" className={cn("pointer-events-none relative mt-0.5 grid size-4 shrink-0 place-items-center rounded-full hz-transition", selected ? "bg-hz-ink-fill text-hz-on-ink" : "bg-hz-well shadow-hz-well")}>
                {selected && <Icons.Check className="size-2.5" />}
              </span>
              <div className="pointer-events-none relative flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span id={`${pid}-title`} className="text-hz-md font-medium text-hz-fg">{o.title}</span>
                  {(o.recommended || o.effort) && (
                    <span id={`${pid}-meta`} className="contents">
                      {o.recommended && <Badge tone="ai" size="sm" icon={<Icons.Sparkles />}>Recommended</Badge>}
                      {o.effort && <Badge tone="neutral" size="sm" className="ml-auto">{EFFORT[o.effort]}</Badge>}
                    </span>
                  )}
                </div>
                <p id={`${pid}-desc`} className="text-hz-base text-hz-fg-muted">{o.description}</p>
                {(o.pros || o.cons) && (
                  <div id={`${pid}-notes`} className="grid grid-cols-2 gap-x-4 gap-y-1">
                    <div>
                    {o.pros && <span className="sr-only">Pros:</span>}
                    <ul className="flex flex-col gap-1">
                      {o.pros?.map((p) => <li key={p} className="flex items-start gap-1.5 text-hz-sm text-hz-fg"><Icons.Check aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-hz-success" />{p}</li>)}
                    </ul>
                    </div>
                    <div>
                    {o.cons && <span className="sr-only">Cons:</span>}
                    <ul className="flex flex-col gap-1">
                      {o.cons?.map((c) => <li key={c} className="flex items-start gap-1.5 text-hz-sm text-hz-fg-muted"><Icons.Minus aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-hz-fg-subtle" />{c}</li>)}
                    </ul>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </RRadioGroup.Root>
      <div className="flex justify-end">
        <Button variant="primary" disabled={!current} onClick={() => onConfirm?.(current)}>Confirm</Button>
      </div>
    </Card>
  );
}
