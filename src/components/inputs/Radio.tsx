import { RadioGroup as RRadioGroup } from "radix-ui";
import { createContext, useContext, useId, useRef } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import type { ControlState } from "../../lib/types";
import { useControllable } from "../../lib/useControllable";
import { CHOICE_DESCRIPTION, CHOICE_DISABLED, CHOICE_FOCUS, CHOICE_LIVE_OFF_ATTR, CHOICE_LIVE_ON_ATTR, CHOICE_OFF_ATTR, CHOICE_ROW, choiceState } from "./choice";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { itemsOf, useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export interface RadioOption { value: string; label: React.ReactNode; description?: React.ReactNode; disabled?: boolean }

export interface RadioGroupProps {
  options?: RadioOption[];
  value?: string;
  defaultValue?: string;
  /** The chosen value, with who chose it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (v: string, details: ChangeDetails) => void;
  orientation?: "vertical" | "horizontal";
  disabled?: boolean;
  /** Custom layout made of `Radio` items; used when `options` is omitted. */
  children?: React.ReactNode;
  className?: string;
  "aria-label"?: string;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_OPTIONS: RadioOption[] = [
  { value: "merge", label: "Merge", description: "Keep every commit and add a merge commit" },
  { value: "rebase", label: "Rebase", description: "Replay commits on top of the target branch" },
  { value: "squash", label: "Squash and merge", description: "Combine all commits into one" },
];

const InGroup = createContext<{ disabled?: boolean } | null>(null);

const ORIENTATION = { vertical: "flex-col gap-3", horizontal: "flex-row flex-wrap gap-x-6 gap-y-3" } as const;

/** Exclusive choice. Pass `options`, or `Radio` children for a custom layout.
 *
 * @example
 * ```tsx
 * const STRATEGIES = [
 *   { value: "merge", label: "Merge", description: "Keep every commit and add a merge commit" },
 *   { value: "rebase", label: "Rebase", description: "Replay commits on top of the target branch" },
 *   { value: "squash", label: "Squash and merge", description: "Combine all commits into one" },
 * ];
 *
 * <RadioGroup aria-label="Merge strategy" options={STRATEGIES} defaultValue="rebase" />
 * ```
 * @see {@link https://horizonui.dev/docs/components/radio-group.md}
 */
export function RadioGroup(props: RadioGroupProps) {
  const demo = isDemo(props);
  const {
    options,
    value,
    defaultValue,
    onValueChange,
    orientation = "vertical",
    disabled,
    children,
    className,
    "aria-label": ariaLabel,
    ref,
  } = props;
  const items = options ?? (children ? undefined : demo ? DEFAULT_OPTIONS : []);
  const [current, setCurrent] = useControllable<string>({
    value,
    defaultValue: defaultValue ?? (demo ? DEFAULT_OPTIONS[0].value : ""),
    onChange: onValueChange,
  });
  const root = useRef<HTMLDivElement>(null);
  useAgentNode(() => ({
    kind: "RadioGroup", element: root, disabled, state: { value: current },
    items: items ? itemsOf(items) : [...(root.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]') ?? [])].map((b) => ({ value: b.value, label: (b.closest("label") ?? b.parentElement)?.textContent?.trim() || b.value })),
    actions: { setValue: (v: string) => setCurrent(v, "agent") },
  }));
  return (
    <RRadioGroup.Root
      ref={setRefs(root, ref)}
      value={current}
      onValueChange={(v) => setCurrent(v)}
      orientation={orientation}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn("flex", ORIENTATION[orientation], className)}
    >
      <InGroup.Provider value={{ disabled }}>
        {items
          ? items.map((o) => (
              <Radio key={o.value} value={o.value} description={o.description} disabled={o.disabled}>
                {o.label}
              </Radio>
            ))
          : children}
      </InGroup.Provider>
    </RRadioGroup.Root>
  );
}

/** One radio with its label; place inside a `RadioGroup`. A standalone Radio (outside any group) is its own single-item group.
 *
 * @example
 * ```tsx
 * <RadioGroup aria-label="Line endings" defaultValue="lf">
 *   <Radio value="lf">LF (Unix and macOS)</Radio>
 *   <Radio value="crlf">CRLF (Windows)</Radio>
 *   <Radio value="cr" description="Rarely used; kept for legacy files">CR (Classic)</Radio>
 * </RadioGroup>
 * ```
 * @see {@link https://horizonui.dev/docs/components/radio.md}
 */
export function Radio(props: RadioProps) {
  const demo = isDemo(props);
  const inGroup = useContext(InGroup);
  const value = props.value ?? (demo ? "merge" : "");
  const children = props.children ?? (demo ? "Merge" : undefined);
  // Outside a RadioGroup (docs, zero-prop render) the radio brings its own single-item group.
  return inGroup ? <RadioItem {...props} value={value} children={children} /> : (
    <RRadioGroup.Root defaultValue={value} aria-label={typeof children === "string" ? children : demo ? "Merge strategy" : undefined}>
      <RadioItem {...props} value={value} children={children} />
    </RRadioGroup.Root>
  );
}

export interface RadioProps {
  value?: string;
  children?: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  state?: ControlState;
  className?: string;
  /** Ref to the radio button. */
  ref?: Ref<HTMLButtonElement>;
}

function RadioItem({
  value = "",
  children,
  description,
  disabled: disabledProp,
  state,
  className,
  ref,
}: RadioProps) {
  const id = useId();
  const group = useContext(InGroup);
  const disabled = disabledProp || group?.disabled;
  const cs = choiceState(state);
  return (
    <div className={cn(CHOICE_ROW, disabled && CHOICE_DISABLED, className)}>
      <RRadioGroup.Item
        ref={ref}
        id={id}
        value={value}
        disabled={disabled}
        aria-describedby={description ? `${id}-desc` : undefined}
        data-hz-focused={cs["data-hz-focused"]}
        className={cn(
          "group mt-px flex size-4 shrink-0 items-center justify-center rounded-full hz-transition",
          CHOICE_OFF_ATTR,
          CHOICE_LIVE_OFF_ATTR,
          CHOICE_LIVE_ON_ATTR,
          "data-[state=checked]:bg-hz-ink-fill data-[state=checked]:text-hz-on-ink data-[state=checked]:shadow-hz-fill",
          CHOICE_FOCUS,
          cs.className,
        )}
      >
        <RRadioGroup.Indicator forceMount asChild>
          <span className="block size-1.5 scale-0 rounded-full bg-current transition-transform duration-[180ms] ease-[var(--hz-ease-spring)] group-data-[state=checked]:scale-100" />
        </RRadioGroup.Indicator>
      </RRadioGroup.Item>
      <div className="flex flex-col gap-0.5">
        <label htmlFor={id} className={disabled ? "cursor-not-allowed" : "cursor-pointer"}>{children}</label>
        {description && <span id={`${id}-desc`} className={CHOICE_DESCRIPTION}>{description}</span>}
      </div>
    </div>
  );
}

