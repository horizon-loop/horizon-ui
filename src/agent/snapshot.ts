/* What the bridge reports about registered components: a view per component (element, name, row, section, visibility),
 * the snapshot entry an agent reads, and the values record `act` returns. */
import type { AgentItem, AgentNodeSpec } from "../lib/agentKey";
import { actionsOf, itemsOf } from "./adapters";
import { closedPlaces } from "./closed";
import type { Bridge, Entry } from "./createAgent";
import { MANIFEST } from "./manifest.gen";
import { confirmOf } from "./marks";
import { accessibleName, isAgentHidden, isShown, rowOf, sectionOf, textOf } from "./names";
import { isSecret, redactValue } from "./redact";
import type { AgentComponent, KindManifest } from "./types";

export const SNAPSHOT_CAP = 100;

/** Labels of the buttons inside an element (an open dialog's footer). */
export const buttonsOf = (el: Element) =>
  [...el.querySelectorAll("button")].filter((b) => !b.closest("[data-agent-hidden]")).map((b) => textOf(b) || b.getAttribute("aria-label") || "").filter(Boolean);
const ITEMS_CAP = 10;
const TEXT_CAP = 1500;

export interface View {
  entry: Entry;
  spec: AgentNodeSpec;
  el: Element | null;
  /** A person can see it now. */
  shown: boolean;
  /** Inside data-agent-hidden. */
  hidden: boolean;
  label?: string;
  row?: string;
  section: string[];
  secret: boolean;
  manifest?: KindManifest;
  items?: AgentItem[];
  /** Its actions, callable by name. */
  run: Record<string, (...args: never[]) => unknown>;
  actions: string[];
  confirm?: string;
}

export function elementOf(spec: AgentNodeSpec): Element | null {
  return typeof spec.element === "function" ? spec.element() : spec.element.current;
}

const OWNER = "[data-hz-agent-owner]";

/** Inside a component that speaks for its parts (a Question's rows, a PermissionPrompt's buttons, a composer's model
 * picker): the part never shows on its own, whether or not the bridge includes the owner. */
function isPart(el: Element, kind: string): boolean {
  const own = el.closest(OWNER);
  if (!own) return false;
  if (own !== el || own.getAttribute("data-hz-agent-owner") !== kind) return true;
  return !!el.parentElement?.closest(OWNER);
}

export function view(bridge: Bridge, entry: Entry): View {
  const spec = entry.node.read();
  const el = elementOf(spec);
  // An open menu or popover leaves its trigger aria-hidden behind the popup; it still answers to its name.
  const shown = !!el && !isPart(el, spec.kind) && (isShown(el) || (spec.state?.open === true && el.isConnected && !el.closest("[hidden], [inert]")));
  const manifest = MANIFEST[spec.kind];
  const run = actionsOf(spec, el);
  const actions = spec.disabled ? [] : Object.keys(run).filter((a) => !manifest || a in manifest.actions);
  return {
    entry, spec, el, shown,
    hidden: !!el && isAgentHidden(el),
    label: spec.label ?? (el ? accessibleName(el) : undefined),
    row: el ? rowOf(el) : undefined,
    section: el ? sectionOf(el) : [],
    secret: isSecret(el, spec),
    manifest,
    items: itemsOf(spec, el),
    run,
    actions,
    confirm: confirmOf(el, spec, bridge.guards),
  };
}

/** Every registered component, in page order. */
export function views(bridge: Bridge): View[] {
  const all = [...bridge.entries.values()].map((entry) => view(bridge, entry));
  return all.sort((a, b) => {
    if (!a.el || !b.el) return a.entry.order - b.entry.order;
    const pos = a.el.compareDocumentPosition(b.el);
    return pos & 4 ? -1 : pos & 2 ? 1 : a.entry.order - b.entry.order;
  });
}

/** Views an agent may see: shown and not inside data-agent-hidden. */
export const visibleViews = (bridge: Bridge) => views(bridge).filter((v) => v.shown && !v.hidden);

/** The state an agent reads, with private values redacted. */
export function stateOf(v: View): Record<string, unknown> {
  const state: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(v.spec.state ?? {})) state[key] = v.secret && key !== "open" ? redactValue(value) : value;
  return state;
}

export function signature(v: View): string {
  return [v.spec.kind, v.label ?? "", v.row ?? "", v.section.join(" > ")].join("|");
}

/** One snapshot entry. `withSection` adds the labelled regions around it (look-alikes, off-page entries). */
export function describe(v: View, withSection = false): AgentComponent {
  const entry: AgentComponent = { ref: v.entry.ref, component: v.spec.kind, actions: v.actions };
  if (v.label) entry.label = v.label;
  if (v.row && v.row !== v.label) entry.row = v.row;
  if (withSection && v.section.length) entry.section = v.section.join(" > ");
  Object.assign(entry, stateOf(v));
  const items = v.items;
  if (items?.length) {
    if (items.length > ITEMS_CAP) entry.more = items.length;
    else entry.items = items.map(({ value, label }) => ({ value, label }));
  }
  if (v.spec.overlay && v.el && v.spec.state?.open !== false) {
    const text = textOf(v.el, TEXT_CAP);
    if (text) entry.text = text;
    const buttons = buttonsOf(v.el);
    if (buttons.length) entry.buttons = buttons;
  }
  if (v.spec.disabled) entry.disabled = true;
  if (v.confirm) entry.confirm = v.confirm;
  v.entry.last = { ...entry, section: v.section.join(" > ") || undefined };
  v.entry.secret = v.secret;
  return entry;
}

/** Labels that more than one visible component shares: those entries carry their section. */
export function sharedLabels(vs: View[]): Set<string> {
  const seen = new Set<string>();
  const shared = new Set<string>();
  for (const v of vs) {
    const key = `${v.label ?? ""}`.toLowerCase();
    if (!key) continue;
    if (seen.has(key)) shared.add(key);
    seen.add(key);
  }
  return shared;
}

export function snapshot(bridge: Bridge): AgentComponent[] {
  const vs = visibleViews(bridge);
  const shared = sharedLabels(vs);
  const entries = vs.map((v) => describe(v, shared.has((v.label ?? "").toLowerCase())));
  const offPage = bridge.remembered.map((r) => ({ ...r }));
  const places = closedPlaces(vs);
  const closed: AgentComponent[] = places.length ? [{ ref: "closed", component: "closed", closed: places.map((p) => p.path.join(" > ")), note: "One act reaches the components behind these by label; query with closed: true lists them.", actions: [] }] : [];
  const all = [...entries, ...offPage];
  if (all.length + closed.length <= SNAPSHOT_CAP) return [...all, ...closed];
  // Keep open overlays, then fill up to the cap, and say how many were left out.
  const open = all.filter((e) => e.open === true);
  const rest = all.filter((e) => e.open !== true).slice(0, SNAPSHOT_CAP - 1 - closed.length - open.length);
  return [...open, ...rest, { ref: "more", component: "more", more: all.length - open.length - rest.length, use: "query", actions: [] }, ...closed];
}

/** Every field's value or checked state, keyed by ref and label, remembered fields included; open overlays left out. */
export function values(bridge: Bridge, vs: View[], keep: Set<string> = new Set()): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const rows: [string, string, unknown][] = [];
  const add = (ref: string, label: string | undefined, kind: string, state: Record<string, unknown>) => {
    if (state.open === true) return;
    for (const key of ["value", "checked"]) if (key in state) rows.push([ref, `${ref} ${label ?? kind}`, state[key]]);
  };
  for (const v of vs) add(v.entry.ref, v.label, v.spec.kind, stateOf(v));
  for (const r of bridge.remembered) add(r.ref, r.label, r.component, r);
  const first = rows.filter(([ref]) => keep.has(ref));
  const others = rows.filter(([ref]) => !keep.has(ref));
  const picked = [...first, ...others].slice(0, SNAPSHOT_CAP);
  for (const [, key, value] of picked) out[key] = value;
  if (rows.length > picked.length) out.more = rows.length - picked.length;
  return out;
}
