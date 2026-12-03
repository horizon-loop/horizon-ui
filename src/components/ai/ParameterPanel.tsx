import { useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { Card } from "../data/Card";
import { Slider } from "../inputs/Slider";
import { Switch } from "../inputs/Switch";
import { DEMO_PARAMS } from "./fixtures";
import { isDemo } from "../../lib/demo";

export interface ParameterField { id: string; label: string; min: number; max: number; step: number; value: number; format?: (v: number) => string; hint?: string }
export interface ParameterPanelProps {
  fields?: ParameterField[];
  options?: { id: string; label: string; checked: boolean }[];
  onChange?: (id: string, v: number | boolean) => void;
  onReset?: () => void;
  title?: string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** A value the user set, remembered with the prop value it was set against. A host that changes the prop wins over it. */
interface Draft<T> { v: T; base: T }

/** Generation settings: a slider per field with its live formatted value, then switches. Values follow the `fields` and `options` props; edits show at once and are reported through `onChange`.
 *
 * @example
 * ```tsx
 * <ParameterPanel />
 * ```
 * @see {@link https://horizonui.dev/docs/components/parameter-panel.md}
 */
export function ParameterPanel(props: ParameterPanelProps) {
  const demo = isDemo(props);
  const { fields = demo ? DEMO_PARAMS.fields : [], options = demo ? DEMO_PARAMS.options : [], onChange, onReset, title = demo ? "Generation" : undefined, className, ref } = props;
  const [numbers, setNumbers] = useState<Record<string, Draft<number>>>({});
  const [flags, setFlags] = useState<Record<string, Draft<boolean>>>({});
  const numberOf = (f: ParameterField) => (numbers[f.id]?.base === f.value ? numbers[f.id].v : f.value);
  const flagOf = (o: { id: string; checked: boolean }) => (flags[o.id]?.base === o.checked ? flags[o.id].v : o.checked);
  return (
    <Card
      ref={ref} title={<span className="flex items-center gap-1.5"><Icons.Sliders aria-hidden="true" className="size-4 text-hz-fg-muted" />{title}</span>} description={null}
      actions={<Button variant="ghost" size="sm" leading={<Icons.Undo />} onClick={() => { setNumbers({}); setFlags({}); onReset?.(); }}>Reset</Button>}
      className={cn("font-hz-sans", className)}
    >
      <div className="flex flex-col gap-4">
        {fields.map((f) => (
            <div key={f.id} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-hz-base font-medium text-hz-fg">{f.label}</span>
                {f.hint && <span className="truncate text-hz-sm text-hz-fg-muted">{f.hint}</span>}
              </div>
              <Slider
                min={f.min} max={f.max} step={f.step} format={f.format} aria-label={f.label} valueClassName="w-20 shrink-0"
                value={[numberOf(f)]}
                onValueChange={([n]) => { setNumbers((d) => ({ ...d, [f.id]: { v: n, base: f.value } })); onChange?.(f.id, n); }}
              />
            </div>
        ))}
        {options.length > 0 && (
          <div className="hz-hairline-t flex flex-col gap-2.5 pt-3.5">
            {options.map((o) => (
              <Switch
                key={o.id} size="sm" checked={flagOf(o)}
                onCheckedChange={(c) => { setFlags((d) => ({ ...d, [o.id]: { v: c, base: o.checked } })); onChange?.(o.id, c); }}
              >{o.label}</Switch>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
