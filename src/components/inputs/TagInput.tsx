import { Popover } from "radix-ui";
import { useRef, useState } from "react";
import type { Ref } from "react";
import { cn } from "../../lib/cn";
import { isComposing } from "../../lib/ime";
import type { ControlState } from "../../lib/types";
import { useControllable } from "../../lib/useControllable";
import { useListNav } from "../../lib/useListNav";
import { Tag } from "../data/Tag";
import { Portal } from "../foundations/Portal";
import { useFieldWiring } from "./field";
import { OPTION, TRAY } from "./list";
import { FIELD_BARE, WELL_BASE, WELL_DISABLED, WELL_VALIDATION, focusField, wellState } from "./well";
import type { Validation } from "./well";
import { isDemo } from "../../lib/demo";
import type { ChangeDetails } from "../../lib/changeDetails";
import { useAgentNode } from "../../lib/useAgentNode";
import { setRefs } from "../../lib/setRefs";

export interface TagInputProps {
  value?: string[];
  defaultValue?: string[];
  /** The new tags, with who changed it (`details.source`); `details.cancel()` keeps the current one. */
  onValueChange?: (v: string[], details: ChangeDetails) => void;
  suggestions?: string[];
  placeholder?: string;
  max?: number;
  disabled?: boolean;
  validation?: Validation;
  required?: boolean;
  id?: string;
  "aria-describedby"?: string;
  /** Renders a hover or focused look statically (mocks, docs). */
  state?: ControlState;
  /** Shows the suggestion tray on first render (docs, screenshots). */
  defaultOpen?: boolean;
  className?: string;
  "aria-label"?: string;
  ref?: Ref<HTMLDivElement>;
}

const DEFAULT_SUGGESTIONS = ["backend", "infra", "docs", "bug", "feature"];

/** Free-form tags: removable chips plus an inline input. Enter or comma adds, Backspace on empty removes the last; suggestions open in a tray (ArrowUp/Down, Enter, Escape).
 *
 * @example
 * ```tsx
 * const SUGGESTIONS = ["frontend", "backend", "billing", "urgent", "bug", "docs", "refactor"];
 *
 * <>
 *   <TagInput defaultValue={["billing", "refactor"]} suggestions={SUGGESTIONS} aria-label="Labels" />
 *   <TagInput defaultValue={[]} placeholder="Add a label" suggestions={SUGGESTIONS} aria-label="Empty labels" />
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/tag-input.md}
 */
export function TagInput(props: TagInputProps) {
  const demo = isDemo(props);
  const {
    value,
    defaultValue = demo ? ["frontend", "urgent"] : [],
    onValueChange,
    suggestions = demo ? DEFAULT_SUGGESTIONS : [],
    placeholder = "Add tag…",
    max,
    disabled,
    validation: validationProp,
    required: requiredProp,
    id: idProp,
    "aria-describedby": describedByProp,
    state,
    defaultOpen,
    className,
    "aria-label": ariaLabel = "Tags",
    ref,
  } = props;
  const field = useFieldWiring({ id: idProp, validation: validationProp, required: requiredProp, "aria-describedby": describedByProp });
  const [tags, setTags] = useControllable<string[]>({ value, defaultValue, onChange: onValueChange });
  const self = useRef<HTMLDivElement>(null);
  useAgentNode(() => ({ kind: "TagInput", element: self, disabled, state: { value: tags }, set: setTags }));
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const ws = wellState(state);

  const full = max !== undefined && tags.length >= max;
  const taken = (t: string) => tags.some((x) => x.toLowerCase() === t.toLowerCase());
  const offered = full || disabled ? [] : suggestions.filter((s) => !taken(s) && s.toLowerCase().includes(text.trim().toLowerCase()));
  const open = (focused || defaultOpen === true) && !dismissed && offered.length > 0;
  const nav = useListNav({
    count: offered.length,
    open,
    onOpenChange: (o) => setDismissed(!o),
  });
  const { active, setActive } = nav;
  const add = (raw: string) => {
    const t = raw.trim();
    setText("");
    nav.reset();
    if (!t || full || taken(t)) return;
    setTags([...tags, t]);
  };
  const remove = (t: string) => setTags(tags.filter((x) => x !== t));

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (nav.onKeyDown(e)) return;
    if (e.key === "Enter" || e.key === ",") {
      if (isComposing(e)) return;
      e.preventDefault();
      add(open && active >= 0 && e.key === "Enter" ? offered[active] : text);
    } else if (e.key === "Backspace" && !text && tags.length) {
      remove(tags[tags.length - 1]);
    }
  };

  return (
    <Popover.Root open={open}>
      <Popover.Anchor asChild>
        <div
          ref={setRefs(self, ref)}
          data-hz-focused={ws["data-hz-focused"]}
          data-hz-hover={ws["data-hz-hover"]}
          onMouseDown={focusField}
          className={cn(WELL_BASE, "flex min-h-hz-field flex-wrap items-center gap-1.5 py-1.5", WELL_VALIDATION[field.validation], disabled && WELL_DISABLED, className)}
        >
          {tags.map((t) => (
            <Tag key={t} className="hz-animate-pop-in" onRemove={disabled ? undefined : () => remove(t)}>{t}</Tag>
          ))}
          <input
            id={field.id}
            role="combobox"
            aria-label={ariaLabel}
            aria-expanded={open}
            aria-controls={open ? nav.listId : undefined}
            aria-activedescendant={nav.activeId}
            aria-invalid={field["aria-invalid"]}
            aria-describedby={field.describedBy}
            required={field.required}
            aria-autocomplete="list"
            autoComplete="off"
            disabled={disabled}
            value={text}
            placeholder={tags.length ? undefined : placeholder}
            onChange={(e) => { setText(e.target.value); nav.reset(); setDismissed(false); }}
            onFocus={() => { setFocused(true); setDismissed(false); }}
            onBlur={() => { setFocused(false); nav.reset(); }}
            onKeyDown={onKeyDown}
            className={cn(FIELD_BARE, "min-w-16 py-0.5")}
          />
        </div>
      </Popover.Anchor>
      <Portal>
        <Popover.Content
          aria-label="Suggested tags"
          align="start"
          sideOffset={6}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          className={cn(TRAY, "hz-overlay-motion z-50 min-w-[var(--radix-popover-trigger-width)] text-hz-fg")}
        >
          <div id={nav.listId} role="listbox" aria-label="Suggested tags">
            {offered.map((s, i) => (
              <div
                key={s}
                id={nav.optionId(i)}
                role="option"
                aria-selected={i === active}
                data-active={i === active ? "" : undefined}
                onMouseDown={(e) => { e.preventDefault(); add(s); }}
                onMouseEnter={() => setActive(i)}
                className={OPTION}
              >
                {s}
              </div>
            ))}
          </div>
        </Popover.Content>
      </Portal>
    </Popover.Root>
  );
}
