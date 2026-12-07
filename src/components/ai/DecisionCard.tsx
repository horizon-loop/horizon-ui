import { RadioGroup as RRadioGroup } from "radix-ui";
import { useId, useRef, useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { Card } from "../data/Card";
import { OptionRow } from "./Question";
import { DEMO_DECISIONS } from "./fixtures";
import { isDemo } from "../../lib/demo";
import { useAgentNode } from "../../lib/useAgentNode";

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

/**
 * A choice for the user to make: one answer from a list of rows, the recommended one starred and picked at first, each row
 * opening to its gains and costs, and a Confirm button. It is Question's single-answer case with Question's rows; use
 * Question for several answers, free text or a thread. Arrow keys move between the answers.
 *
 * @example
 * ```tsx
 * const noop = () => {};
 *
 * <DecisionCard onConfirm={noop} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/decision-card.md}
 */
export function DecisionCard(props: DecisionCardProps) {
  const demo = isDemo(props);
  const { options = demo ? DEMO_DECISIONS : [], value, defaultValue, onValueChange, onConfirm, title = demo ? "How should I fix the flaky test?" : undefined, className, ref } = props;
  const uid = useId();
  const [current, setCurrent] = useControllable<string>({
    value, defaultValue: defaultValue ?? options.find((o) => o.recommended)?.id ?? options[0]?.id ?? "", onChange: onValueChange,
  });
  // The picked row starts open; picking another opens it instead.
  const [open, setOpen] = useState<string | undefined>(current || undefined);
  const pick = (id: string) => { setCurrent(id); setOpen(id); };
  // Opt-in for an agent bridge (include "DecisionCard"): select picks an option by its title.
  const self = useRef<HTMLDivElement>(null);
  useAgentNode(() => ({ kind: "DecisionCard", element: self, label: title, state: { value: current }, items: options, set: pick, extra: { confirm: () => onConfirm?.(current) } }));
  return (
    // The outer box is the query container for the rows' and the card's narrow layout (a container cannot query itself).
    <div ref={self} data-hz-agent-owner="DecisionCard" className="@container min-w-0">
    <Card
      ref={ref} description={null} className={cn("font-hz-sans @max-[32rem]:p-3.5", className)}
      title={<span className="flex items-center gap-1.5"><Icons.Sparkles aria-hidden="true" className="size-4 text-hz-ai-2" /><span id={`${uid}-title`} role="heading" aria-level={3}>{title}</span></span>}
    >
      <RRadioGroup.Root value={current} onValueChange={pick} aria-labelledby={`${uid}-title`} className="flex flex-col rounded-hz-card ring-1 ring-hz-line">
        {options.map((o, i) => (
          <OptionRow
            key={o.id} id={`${uid}-${i}`} multiple={false} on={current === o.id} open={open === o.id}
            option={{ id: o.id, label: o.title, description: o.description, pros: o.pros, cons: o.cons, recommended: o.recommended, effort: o.effort }}
            onPick={() => pick(o.id)} onOpenChange={(next) => setOpen(next ? o.id : undefined)}
          />
        ))}
      </RRadioGroup.Root>
      <div className="flex justify-end">
        <Button variant="primary" size="sm" disabled={!current} onClick={() => onConfirm?.(current)} className="@max-[32rem]:h-hz-control-lg @max-[32rem]:px-4 @max-[32rem]:text-hz-base">Confirm</Button>
      </div>
    </Card>
    </div>
  );
}
