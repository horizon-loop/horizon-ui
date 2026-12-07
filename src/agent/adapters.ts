/* What each built-in kind does for an agent. Components hand the bridge raw facts (their element, state, setter and
 * items, as useAgentNode's spec); the actions live here, in @horizonloop/ui/agent, so an app that never imports the bridge
 * doesn't ship them. A custom component passes `actions` of its own instead. */
import { AGENT_WRITE, type AgentItem, type AgentNodeSpec } from "../lib/agentKey";

type Action = (...args: never[]) => unknown;

/** Plain text of a React node or a string (an option's label), without importing React. */
export function nodeText(node: unknown): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (typeof node === "object" && "props" in node) return nodeText((node as { props: { children?: unknown } }).props.children);
  return "";
}

interface RawItem { value?: string; id?: string; label?: unknown; title?: unknown; name?: unknown; disabled?: boolean; type?: string; items?: RawItem[]; children?: RawItem[] }

/** A component's choices as the bridge lists them: options, tab and accordion items, menu items (submenus flattened). */
export function itemsOf(spec: AgentNodeSpec, el: Element | null): AgentItem[] | undefined {
  if (!spec.items) {
    if (spec.kind === "RadioGroup" && el) {
      return [...el.querySelectorAll<HTMLButtonElement>('[role="radio"]')].map((b) => ({ value: b.value, label: (b.closest("label") ?? b.parentElement)?.textContent?.trim() || b.value }));
    }
    return undefined;
  }
  const flat = (raw: readonly RawItem[]): AgentItem[] =>
    raw.flatMap((it): AgentItem[] => {
      if (it.type === "submenu") return flat(it.items ?? []);
      if (it.type === "separator" || it.type === "label" || it.type === "radio") return [];
      const value = it.value ?? it.id ?? "";
      const own: AgentItem = { value, label: nodeText(it.label ?? it.title ?? it.name) || value, ...(it.disabled ? { disabled: true } : {}) };
      // A tree's nodes, children after their parent.
      return it.children ? [own, ...flat(it.children)] : [own];
    });
  return flat(spec.items as readonly RawItem[]);
}

function findRaw(raw: readonly RawItem[], id: string): (RawItem & { onSelect?: () => void; onCheckedChange?: (v: boolean) => void; checked?: boolean }) | undefined {
  for (const it of raw) {
    if (it.type === "submenu") {
      const found = findRaw(it.items ?? [], id);
      if (found) return found;
    } else if ((it.id ?? it.value) === id) return it;
  }
  return undefined;
}

/** Writes a field's text the way typing does (native setter, then `input`), flagged so the field reports source "agent". */
export function writeText(el: Element | null, value: string) {
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) throw new Error("the field isn't on the page");
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const marked = el as Element & { [AGENT_WRITE]?: boolean };
  marked[AGENT_WRITE] = true;
  try {
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  } finally {
    marked[AGENT_WRITE] = false;
  }
}

/** Clicks the button inside `root` whose text or aria-label is `text` (case and spacing aside). */
export function pressButton(root: Element | null, text: string) {
  const name = (b: HTMLButtonElement) => (b.textContent?.trim() || b.getAttribute("aria-label") || "").toLowerCase().replace(/\s+/g, " ");
  const buttons = [...(root?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
  const want = text.trim().toLowerCase().replace(/\s+/g, " ");
  const button = buttons.find((b) => name(b) === want);
  if (!button) throw new Error(`there is no button "${text}". Buttons: ${buttons.map(name).filter(Boolean).join(", ") || "none"}.`);
  if (button.disabled) throw new Error(`"${text}" is disabled.`);
  button.click();
}

const TEXT_KINDS: Record<string, true> = { TextField: true, TextArea: true, SearchField: true };

/** The actions an agent can call on a component, by name. */
export function actionsOf(spec: AgentNodeSpec, el: Element | null): Record<string, Action> {
  if (spec.actions) return spec.actions;
  const state = spec.state ?? {};
  const set = (value: unknown) => spec.set?.(value as never, "agent");
  const press = () => {
    if (!(el instanceof HTMLElement)) throw new Error("it isn't on the page");
    el.click();
  };
  if (TEXT_KINDS[spec.kind]) return { setValue: (v: string) => writeText(el, v), clear: () => writeText(el, "") };
  switch (spec.kind) {
    case "Button":
    case "IconButton":
      return { press };
    case "Switch":
    case "Checkbox":
      return { setChecked: (v: boolean) => set(v), toggle: () => set(state.checked !== true) };
    case "ToggleButton":
      return { setPressed: (v: boolean) => set(v), toggle: () => set(state.pressed !== true), press: () => set(state.pressed !== true) };
    case "TagInput": {
      const tags = (state.value as string[] | undefined) ?? [];
      return { setValue: (v: string[]) => set(v), add: (t: string) => set(tags.includes(t) ? tags : [...tags, t]), remove: (t: string) => set(tags.filter((x) => x !== t)), clear: () => set([]) };
    }
    case "Collapsible":
    case "Popover":
      return { open: () => set(true), close: () => set(false), toggle: () => set(!state.open) };
    case "Pagination": {
      const page = Number(state.value);
      return { setValue: (v: number | string) => set(Number(v)), next: () => set(page + 1), previous: () => set(page - 1) };
    }
    case "Stepper": {
      const at = Number(state.current);
      const { last, onFinish } = (spec.extra ?? {}) as { last?: number; onFinish?: () => void };
      return { setCurrent: (v: number | string) => set(Number(v)), next: () => (at >= (last ?? 0) ? onFinish?.() : set(at + 1)), previous: () => set(Math.max(0, at - 1)) };
    }
    case "Sidebar":
      return { setValue: (v: string) => set(v), setCollapsed: (v: boolean) => (spec.extra?.setCollapsed as (v: boolean, s: "agent") => void)(v, "agent") };
    case "CommandPalette":
      return {
        open: () => set(true),
        close: () => set(false),
        setQuery: (v: string) => (spec.extra?.setQuery as (v: string, s: "agent") => void)(v, "agent"),
        press: (id: string) => {
          const item = findRaw((spec.items ?? []) as RawItem[], id);
          if (!item) throw new Error(`the palette has no item ${id}`);
          item.onSelect?.();
          set(false);
        },
      };
    case "Accordion": {
      const open = (state.value as string[] | undefined) ?? [];
      return {
        setValue: (v: string[]) => set(v),
        open: (v: string) => set(open.includes(v) ? open : [...open, v]),
        close: (v: string) => set(open.filter((x) => x !== v)),
        toggle: (v: string) => set(open.includes(v) ? open.filter((x) => x !== v) : [...open, v]),
      };
    }
    case "Dialog":
    case "Sheet":
      return { close: () => set(false), press: (text: string) => pressButton(el, text) };
    case "DropdownMenu":
    case "ContextMenu":
      return {
        open: () => set(true),
        close: () => set(false),
        // The items are data: an agent's press runs the item without opening the menu.
        press: (id: string) => {
          const item = findRaw((spec.items ?? []) as RawItem[], id);
          if (!item) throw new Error(`the menu has no item ${id}`);
          if (item.type === "checkbox") item.onCheckedChange?.(!item.checked);
          else item.onSelect?.();
          if (state.open) set(false);
        },
      };
    case "Question": {
      const { submit, setOtherText, setMoreText } = (spec.extra ?? {}) as Record<string, (v?: string) => void>;
      return { setValue: (v: string[]) => set(v), setOtherText: (v: string) => setOtherText(v), setMoreText: (v: string) => setMoreText(v), submit: () => submit() };
    }
    case "PromptComposer": {
      const { submit, setModel } = (spec.extra ?? {}) as Record<string, (v?: string) => void>;
      return { setValue: (v: string) => set(v), setModel: (v: string) => setModel(v), submit: () => submit() };
    }
    case "DecisionCard":
      return { setValue: (v: string) => set(v), select: (v: string) => set(v), confirm: () => (spec.extra?.confirm as () => void)() };
    case "DataGrid":
      return { setSelected: (v: string[]) => set(v) };
    case "Tree": {
      const open = (state.expanded as string[] | undefined) ?? [];
      const setExpanded = spec.extra?.setExpanded as (v: string[]) => void;
      return {
        setSelected: (v: string) => set(v),
        setExpanded: (v: string[]) => setExpanded(v),
        open: (v: string) => setExpanded(open.includes(v) ? open : [...open, v]),
        close: (v: string) => setExpanded(open.filter((x) => x !== v)),
      };
    }
    case "DiffReview":
    case "PermissionPrompt":
      return {};
    case "ConfirmPopover": {
      const { confirmLabel = "Confirm", cancelLabel = "Cancel", onConfirm } = (spec.extra ?? {}) as { confirmLabel?: string; cancelLabel?: string; onConfirm?: () => void };
      return {
        open: () => set(true),
        close: () => set(false),
        press: (text?: string) => {
          const t = text?.trim().toLowerCase();
          if (t === cancelLabel.toLowerCase()) return void set(false);
          if (t != null && t !== confirmLabel.toLowerCase()) throw new Error(`there is no button "${text}". Buttons: ${cancelLabel}, ${confirmLabel}.`);
          onConfirm?.();
          set(false);
        },
      };
    }
    default: {
      // A choice, a value or an open state: setValue, setChecked or open/close through the component's setter.
      const out: Record<string, Action> = {};
      if ("value" in state) out.setValue = (v: unknown) => set(v);
      if ("checked" in state) out.setChecked = (v: boolean) => set(v);
      if ("open" in state) Object.assign(out, { open: (v?: unknown) => set(v ?? true), close: () => set(false) });
      if (spec.reveals && "value" in state) out.open = (v: unknown) => set(v);
      return out;
    }
  }
}
