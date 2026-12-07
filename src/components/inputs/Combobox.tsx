import { Popover } from "radix-ui";
import { useRef, useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { isComposing } from "../../lib/ime";
import type { ControlSize, ControlState } from "../../lib/types";
import { useControllable } from "../../lib/useControllable";
import { useListNav } from "../../lib/useListNav";
import * as Icons from "../../icons/index";
import { Portal } from "../foundations/Portal";
import type { SelectOption } from "./Select";
import { useFieldWiring } from "./field";
import { OPTION, TRAY } from "./list";
import { FIELD_BARE, WELL_BASE, WELL_DISABLED, WELL_HEIGHT, WELL_VALIDATION, focusField, wellState } from "./well";
import type { Validation } from "./well";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export interface ComboboxProps {
  options?: SelectOption[];
  value?: string;
  defaultValue?: string;
  /** The chosen value, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (v: string, details: ChangeDetails) => void;
  open?: boolean;
  defaultOpen?: boolean;
  /** Open or closed, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onOpenChange?: (v: boolean, details: ChangeDetails) => void;
  placeholder?: string;
  emptyText?: string;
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
  /** Ref to the input. */
  ref?: Ref<HTMLInputElement>;
}

export const DEFAULT_OPTIONS: SelectOption[] = [
  "main",
  "develop",
  "feature/rate-table",
  "feature/apollo-panel",
  "fix/null-checkout",
  "release/2.4",
  "hotfix/login-timeout",
  "chore/bump-deps",
].map((b) => ({ value: b, label: b, icon: <Icons.GitBranch /> }));

const textOf = (o: SelectOption) => (typeof o.label === "string" ? o.label : o.value);

/** Bold the first case-insensitive match of `q` inside a string label. */
function highlight(label: React.ReactNode, q: string) {
  if (typeof label !== "string" || !q) return label;
  const i = label.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return label;
  return (
    <>
      {label.slice(0, i)}
      <span className="font-semibold text-hz-fg">{label.slice(i, i + q.length)}</span>
      {label.slice(i + q.length)}
    </>
  );
}

/** Type-to-filter choice: an input in a well with a tray listbox below it. Focus stays in the input.
 *
 * @example
 * ```tsx
 * const BRANCHES = [
 *   "main",
 *   "develop",
 *   "feature/rate-table",
 *   "feature/apollo-panel",
 *   "fix/null-checkout",
 *   "release/2.4",
 *   "hotfix/login-timeout",
 *   "chore/bump-deps",
 * ].map((b) => ({ value: b, label: b, icon: <Icons.GitBranch /> }));
 *
 * <>
 *   <Combobox aria-label="Branch" options={BRANCHES} placeholder="Checkout branch…" />
 *   <Combobox aria-label="Branch selected" options={BRANCHES} defaultValue="feature/rate-table" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/combobox.md}
 */
export function Combobox(props: ComboboxProps) {
  const demo = isDemo(props);
  const {
    options = demo ? DEFAULT_OPTIONS : [],
    value,
    defaultValue,
    onValueChange,
    open,
    defaultOpen,
    onOpenChange,
    placeholder = demo ? "Checkout branch…" : undefined,
    emptyText = "No matches",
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
  const well = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useControllable<string>({ value, defaultValue: defaultValue ?? "", onChange: onValueChange });
  const [isOpen, setOpen] = useControllable<boolean>({ value: open, defaultValue: defaultOpen ?? false, onChange: onOpenChange });
  const input = useRef<HTMLInputElement>(null);
  // Its choices are props: the bridge lists them without opening the popup.
  useAgentNode(() => ({ kind: "Combobox", element: input, disabled, state: { value: current }, items: options, set: setCurrent }));
  const [text, setText] = useState("");
  const [dirty, setDirty] = useState(false);

  const selected = options.find((o) => o.value === current);
  const display = dirty ? text : selected ? textOf(selected) : "";
  const query = dirty ? text.trim() : "";
  const shown = query ? options.filter((o) => textOf(o).toLowerCase().includes(query.toLowerCase())) : options;

  const expanded = isOpen && !disabled;
  const nav = useListNav({
    count: shown.length,
    isDisabled: (i) => !!shown[i]?.disabled,
    open: isOpen,
    onOpenChange: setOpen,
    onEscape: () => setDirty(false),
  });
  const { active, setActive } = nav;
  const choose = (o: SelectOption) => {
    if (o.disabled) return;
    setCurrent(o.value);
    setDirty(false);
    nav.reset();
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (isComposing(e)) return;
    if (nav.onKeyDown(e)) return;
    if (e.key === "Enter" && expanded && shown[active]) { e.preventDefault(); choose(shown[active]); }
  };

  return (
    <Popover.Root open={isOpen && !disabled} onOpenChange={setOpen}>
      <Popover.Anchor asChild>
        <div ref={well} data-hz-focused={ws["data-hz-focused"]} data-hz-hover={ws["data-hz-hover"]} onMouseDown={focusField} className={cn(WELL_BASE, "flex items-center gap-2", WELL_HEIGHT[size], WELL_VALIDATION[field.validation], disabled && WELL_DISABLED, className)}>
          <input
            ref={setRefs(input, ref)}
            id={field.id}
            role="combobox"
            aria-label={ariaLabel}
            aria-expanded={expanded}
            aria-controls={expanded ? nav.listId : undefined}
            aria-activedescendant={expanded ? nav.activeId : undefined}
            aria-invalid={field["aria-invalid"]}
            aria-describedby={field.describedBy}
            required={field.required}
            aria-autocomplete="list"
            autoComplete="off"
            disabled={disabled}
            placeholder={placeholder}
            value={display}
            onChange={(e) => { setText(e.target.value); setDirty(true); nav.reset(); setOpen(true); }}
            onKeyDown={onKeyDown}
            onBlur={() => { setDirty(false); setOpen(false); nav.reset(); }}
            className={FIELD_BARE}
          />
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label="Show options"
            onMouseDown={(e) => { e.preventDefault(); well.current?.querySelector("input")?.focus(); }}
            onClick={() => setOpen(!isOpen)}
            className="flex size-5 shrink-0 items-center justify-center rounded-full text-hz-fg-subtle hz-transition hover:text-hz-fg"
          >
            <Icons.ChevronDown aria-hidden="true" className="size-4" />
          </button>
        </div>
      </Popover.Anchor>
      <Portal>
        <Popover.Content
          aria-label={ariaLabel ?? "Suggestions"}
          align="start"
          sideOffset={6}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onFocusOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => { if (well.current?.contains(e.target as Node)) e.preventDefault(); }}
          className={cn(TRAY, "hz-overlay-motion z-50 max-h-64 min-w-[var(--radix-popover-trigger-width)] overflow-y-auto text-hz-fg")}
        >
          <div id={nav.listId} role="listbox" aria-label={ariaLabel}>
            {shown.map((o, i) => (
              <div
                key={o.value}
                id={nav.optionId(i)}
                role="option"
                aria-selected={i === active}
                aria-disabled={o.disabled || undefined}
                data-disabled={o.disabled ? "" : undefined}
                data-active={i === active ? "" : undefined}
                data-chosen={o.value === current ? "" : undefined}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o)}
                className={OPTION}
              >
                {o.icon && <span className="flex shrink-0 items-center text-hz-fg-subtle [&_svg]:size-4">{o.icon}</span>}
                <span className="min-w-0 truncate">{highlight(o.label, query)}</span>
                {o.description && <span className="text-hz-sm text-hz-fg-subtle">{o.description}</span>}
                {o.value === current && <Icons.Check aria-hidden="true" className="ml-auto size-3.5 shrink-0 text-hz-fg" />}
              </div>
            ))}
          </div>
          {!shown.length && <div role="status" className="px-2.5 py-2 text-hz-md text-hz-fg-subtle">{emptyText}</div>}
        </Popover.Content>
      </Portal>
    </Popover.Root>
  );
}
