import { Select as RSelect } from "radix-ui";
import { useRef, type Ref } from "react";
import { cn } from "../../lib/cn";
import type { ControlSize, ControlState } from "../../lib/types";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { Portal } from "../foundations/Portal";
import { useFieldWiring } from "./field";
import { GROUP_LABEL, OPTION, TRAY } from "./list";
import { WELL_BASE, WELL_DISABLED, WELL_HEIGHT, WELL_VALIDATION, wellState } from "./well";
import type { ChangeDetails } from "../../lib/changeDetails";
import { itemsOf, useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";
import type { Validation } from "./well";
import { isDemo } from "../../lib/demo";

export interface SelectOption {
  value: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  description?: string;
  disabled?: boolean;
  group?: string;
}

export interface SelectProps {
  options?: SelectOption[];
  value?: string;
  defaultValue?: string;
  /** The chosen value, with who chose it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (v: string, details: ChangeDetails) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (v: boolean) => void;
  placeholder?: string;
  size?: ControlSize;
  disabled?: boolean;
  validation?: Validation;
  required?: boolean;
  id?: string;
  "aria-describedby"?: string;
  /** Renders a hover or focused look statically (mocks, docs). */
  state?: ControlState;
  className?: string;
  "aria-label"?: string;
  /** Ref to the trigger button. */
  ref?: Ref<HTMLButtonElement>;
}

export const DEFAULT_OPTIONS: SelectOption[] = [
  { value: "runtime-21", label: "Runtime 21 · LTS" },
  { value: "runtime-17", label: "Runtime 17 · LTS" },
  { value: "native-image", label: "Native image" },
  { value: "native-preview", label: "Native preview", disabled: true },
];

function Item({ o }: { o: SelectOption }) {
  return (
    <RSelect.Item
      value={o.value}
      disabled={o.disabled}
      className={OPTION}
    >
      {o.icon && <span className="flex shrink-0 items-center text-hz-fg-subtle [&_svg]:size-4">{o.icon}</span>}
      <RSelect.ItemText>{o.label}</RSelect.ItemText>
      {o.description && <span className="text-hz-sm text-hz-fg-subtle">{o.description}</span>}
      <RSelect.ItemIndicator className="ml-auto flex items-center text-hz-fg">
        <Icons.Check aria-hidden="true" className="size-3.5" />
      </RSelect.ItemIndicator>
    </RSelect.Item>
  );
}

/** Single choice from a list. The trigger is a well like TextField; the list opens in a tray.
 *
 * @example
 * ```tsx
 * const RUNTIMES: SelectOption[] = [
 *   { value: "runtime-21", label: "Runtime 21", description: "LTS", icon: <Icons.Cpu /> },
 *   { value: "runtime-17", label: "Runtime 17", description: "LTS", icon: <Icons.Cpu /> },
 *   { value: "native-image", label: "Native image", group: "Native", icon: <Icons.Zap /> },
 *   { value: "native-preview", label: "Native preview", group: "Native", icon: <Icons.Zap />, disabled: true },
 * ];
 *
 * const SIMPLE: SelectOption[] = [
 *   { value: "runtime-21", label: "Runtime 21 · LTS" },
 *   { value: "runtime-17", label: "Runtime 17 · LTS" },
 *   { value: "native-image", label: "Native image" },
 * ];
 *
 * <>
 *   <Select aria-label="Runtime" options={RUNTIMES} defaultValue="runtime-17" />
 *   <Select aria-label="Empty" placeholder="Choose a runtime" defaultValue="" options={SIMPLE} />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/select.md}
 */
export function Select(props: SelectProps) {
  const demo = isDemo(props);
  const {
    options = demo ? DEFAULT_OPTIONS : [],
    value,
    defaultValue,
    onValueChange,
    open,
    defaultOpen,
    onOpenChange,
    placeholder = demo ? "Select SDK" : undefined,
    size = "md",
    disabled,
    validation: validationProp,
    required: requiredProp,
    id: idProp,
    "aria-describedby": describedByProp,
    state,
    className,
    "aria-label": ariaLabel,
    ref,
  } = props;
  const ws = wellState(state);
  const field = useFieldWiring({ id: idProp, validation: validationProp, required: requiredProp, "aria-describedby": describedByProp });
  const validation = field.validation;
  const [current, setCurrent] = useControllable<string>({
    value,
    defaultValue: defaultValue ?? (demo ? DEFAULT_OPTIONS[0].value : ""),
    onChange: onValueChange,
  });
  const [isOpen, setOpen] = useControllable<boolean>({ value: open, defaultValue: defaultOpen ?? false, onChange: onOpenChange });
  const trigger = useRef<HTMLButtonElement>(null);
  useAgentNode(() => ({
    kind: "Select", element: trigger, disabled, state: { value: current }, items: itemsOf(options),
    actions: { setValue: (v: string) => setCurrent(v, "agent") },
  }));

  // Keep first-seen group order; ungrouped options come first.
  const groups: Array<[string | undefined, SelectOption[]]> = [];
  for (const o of options) {
    let g = groups.find(([name]) => name === o.group);
    if (!g) groups.push((g = [o.group, []]));
    g[1].push(o);
  }
  groups.sort((a, b) => Number(a[0] !== undefined) - Number(b[0] !== undefined));

  return (
    <RSelect.Root value={current} onValueChange={(v) => setCurrent(v)} open={isOpen} onOpenChange={(o) => setOpen(o)} disabled={disabled} required={field.required}>
      <RSelect.Trigger
        ref={setRefs(trigger, ref)}
        id={field.id}
        data-hz-focused={ws["data-hz-focused"]}
        data-hz-hover={ws["data-hz-hover"]}
        aria-label={ariaLabel}
        aria-invalid={field["aria-invalid"]}
        aria-describedby={field.describedBy}
        className={cn(
          WELL_BASE,
          "flex w-full items-center justify-between gap-2 text-left outline-none",
          WELL_HEIGHT[size],
          WELL_VALIDATION[validation],
          "data-[placeholder]:text-hz-fg-subtle",
          disabled && WELL_DISABLED,
          className,
        )}
      >
        <span className="min-w-0 flex-1 truncate"><RSelect.Value placeholder={placeholder} /></span>
        <RSelect.Icon asChild>
          <Icons.ChevronDown aria-hidden="true" className="size-4 shrink-0 text-hz-fg-subtle transition-transform data-[state=open]:rotate-180" />
        </RSelect.Icon>
      </RSelect.Trigger>
      <Portal>
        <RSelect.Content
          position="popper"
          sideOffset={6}
          className={cn(TRAY, "hz-overlay-motion z-50 max-h-[var(--radix-select-content-available-height)] min-w-[var(--radix-select-trigger-width)] overflow-hidden text-hz-fg")}
        >
          <RSelect.Viewport>
            {groups.map(([name, list]) =>
              name === undefined ? (
                list.map((o) => <Item key={o.value} o={o} />)
              ) : (
                <RSelect.Group key={name}>
                  <RSelect.Label className={GROUP_LABEL}>{name}</RSelect.Label>
                  {list.map((o) => <Item key={o.value} o={o} />)}
                </RSelect.Group>
              ),
            )}
          </RSelect.Viewport>
        </RSelect.Content>
      </Portal>
    </RSelect.Root>
  );
}
