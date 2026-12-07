import { useEffect, useRef } from "react";
import type { KeyboardEvent, Ref } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import { useListNav } from "../../lib/useListNav";
import * as Icons from "../../icons/index";
import { Button } from "../actions/Button";
import { OPTION } from "../inputs/list";
import { Popover } from "../overlays/Popover";
import { Badge } from "../data/Badge";
import { isDemo } from "../../lib/demo";
import { setRefs } from "../../lib/setRefs";
import { useAgentNode } from "../../lib/useAgentNode";

export interface ModelOption { id: string; name: string; provider?: string; description?: string; context?: string; badge?: string; speed?: 1 | 2 | 3; intelligence?: 1 | 2 | 3 }
export interface ModelPickerProps {
  models?: ModelOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Ghost trigger ("Apollo Deep ▾") for toolbars. Default is a keycap button. */
  compact?: boolean;
  disabled?: boolean;
  className?: string;
  /** The trigger button. */
  ref?: Ref<HTMLButtonElement>;
  /** Portal target of the list. Defaults to the document body; a transformed element keeps the list inside it (docs, mocks)
   * and is its collision boundary. */
  container?: HTMLElement | null;
  /** Default true: the list flips and shifts to stay in view. `false` keeps its side (below, above when compact), for a picker pinned open in a mock. */
  avoidCollisions?: boolean;
}

/** The three Apollo tiers. Internal default for ModelPicker and PromptComposer. */
export const DEFAULT_MODELS: ModelOption[] = [
  { id: "apollo-deep", name: "Apollo Deep", description: "Hardest refactors and long investigations", context: "200K", badge: "Most capable", speed: 1, intelligence: 3 },
  { id: "apollo-balanced", name: "Apollo Balanced", description: "Everyday edits, reviews and tests", context: "200K", speed: 2, intelligence: 2 },
  { id: "apollo-fast", name: "Apollo Fast", description: "Quick questions and small fixes", context: "128K", badge: "Fastest", speed: 3, intelligence: 1 },
];
export const DEFAULT_MODEL_ID = "apollo-deep";

/** Three dots, `n` filled. Neutral ink: the gradient is reserved for AI activity. */
function Meter({ label, n }: { label: string; n: 1 | 2 | 3 }) {
  return (
    <span role="img" aria-label={`${label} ${n} of 3`} className="inline-flex items-center gap-1 text-hz-xs text-hz-fg-subtle">
      <span aria-hidden="true">{label}</span>
      <span aria-hidden="true" className="inline-flex gap-0.5">
        {([1, 2, 3] as const).map((i) => <span key={i} className={cn("size-1.5 rounded-full", i <= n ? "bg-hz-fg-muted" : "bg-hz-groove")} />)}
      </span>
    </span>
  );
}

function ModelList({ models, current, onChoose }: { models: ModelOption[]; current: string; onChoose: (id: string) => void }) {
  const nav = useListNav({ count: models.length, open: true, onOpenChange: () => {} });
  const { setActive } = nav;
  // Start on the chosen model so Enter keeps it and arrows move from there.
  useEffect(() => { setActive(Math.max(0, models.findIndex((m) => m.id === current))); }, [models, current, setActive]);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") return; // the popover closes itself
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (models[nav.active]) onChoose(models[nav.active].id);
      return;
    }
    if (e.key === "Home" || e.key === "End") { e.preventDefault(); setActive(e.key === "Home" ? 0 : models.length - 1); return; }
    nav.onKeyDown(e as unknown as KeyboardEvent<HTMLInputElement>);
  };
  return (
    <div
      id={nav.listId}
      role="listbox"
      aria-label="Model"
      tabIndex={0}
      aria-activedescendant={nav.active >= 0 ? nav.optionId(nav.active) : undefined}
      onKeyDown={onKeyDown}
      className="flex flex-col gap-0.5 outline-none hz-focus-ring rounded-hz-key"
    >
      {models.map((m, i) => (
        <div
          key={m.id}
          id={nav.optionId(i)}
          role="option"
          aria-selected={m.id === current}
          data-active={i === nav.active ? "" : undefined}
          onMouseEnter={() => setActive(i)}
          onClick={() => onChoose(m.id)}
          className={cn(OPTION, "h-auto flex-col items-stretch gap-1 py-2")}
        >
          <span className="flex items-center gap-2">
            <span className="min-w-0 truncate font-medium">{m.name}</span>
            {m.badge && <Badge tone="neutral" size="sm">{m.badge}</Badge>}
            {m.id === current && <Icons.Check aria-hidden="true" className="ml-auto size-3.5 shrink-0 text-hz-fg" />}
          </span>
          {m.description && <span className="text-hz-sm text-hz-fg-muted">{m.description}</span>}
          {(m.context || m.speed || m.intelligence) && (
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {m.context && <span className="text-hz-xs text-hz-fg-subtle hz-tabular">{m.context} context</span>}
              {m.speed && <Meter label="Speed" n={m.speed} />}
              {m.intelligence && <Meter label="Depth" n={m.intelligence} />}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/** Chooses the model tier: a trigger that opens a listbox of tiers with context size and speed/depth meters.
 *
 * @example
 * ```tsx
 * const noop = () => {};
 *
 * <ModelPicker open onOpenChange={noop} />
 * ```
 * @see {@link https://horizonui.dev/docs/components/model-picker.md}
 */
export function ModelPicker(props: ModelPickerProps) {
  const demo = isDemo(props, ["compact", "container", "avoidCollisions"]);
  const {
    models = demo ? DEFAULT_MODELS : [], value, defaultValue = demo ? DEFAULT_MODEL_ID : "", onValueChange, open, defaultOpen = false, onOpenChange, compact, disabled, className, ref, container, avoidCollisions,
  } = props;
  const [current, setCurrent] = useControllable<string>({ value, defaultValue, onChange: onValueChange });
  const [isOpen, setOpen] = useControllable<boolean>({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const selected = models.find((m) => m.id === current) ?? models[0];
  // Opt-in for an agent bridge (include "ModelPicker"): the models are its items.
  const self = useRef<HTMLButtonElement>(null);
  useAgentNode(() => ({ kind: "ModelPicker", element: self, label: "Model", disabled, state: { value: current }, items: models.map((m) => ({ value: m.id, label: m.name })), set: setCurrent }));
  const trigger = (
    <Button
      ref={setRefs(self, ref)}
      data-hz-agent-owner="ModelPicker"
      variant={compact ? "ghost" : "secondary"}
      size={compact ? "sm" : "md"}
      disabled={disabled}
      aria-haspopup="listbox"
      className={cn("self-start", className)}
      trailing={<Icons.ChevronDown aria-hidden="true" />}
    >
      {selected?.name ?? "Model"}
    </Button>
  );
  return (
    <Popover
      open={isOpen}
      onOpenChange={setOpen}
      trigger={trigger}
      side={compact ? "top" : "bottom"}
      align="start"
      width={300}
      aria-label="Model"
      className="p-1.5"
      container={container}
      avoidCollisions={avoidCollisions}
    >
      <ModelList models={models} current={selected?.id ?? ""} onChoose={(id) => { setCurrent(id); setOpen(false); }} />
    </Popover>
  );
}
