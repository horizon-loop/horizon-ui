/* Looking behind what is closed. When nothing on the page fits a step, the bridge opens each closed place in turn (another
 * tab, a closed accordion section or collapsible, another page of a pagination), looks, and puts it back, the way find in
 * page looks through a document. Places a place brings with it are looked through too. When exactly one place holds the
 * component, that place opens again and the step runs there. Each opening is an action of its own: `allow` decides it. */
import type { Bridge } from "./createAgent";
import { norm, words } from "./names";
import { describe, visibleViews, type View } from "./snapshot";
import type { AgentAction, AgentComponent } from "./types";

/** At most this many places open per step. */
export const PLACE_LIMIT = 24;
const SETTLE_MS = 600;

/** One closed place: an item of a component whose content mounts only while that item is open. */
export interface Place {
  ref: string;
  item: string;
  label: string;
  /** The places that hold it, outermost first, then this one: its name in errors, like "Notifications > Email". */
  path: string[];
}

export type Decide = (action: AgentAction) => Promise<string | undefined>;

/** Waits until registrations stop changing: what an opening mounts has registered. */
export async function settle(bridge: Bridge) {
  let last = -1;
  const until = Date.now() + SETTLE_MS;
  while (Date.now() < until) {
    await new Promise((resolve) => setTimeout(resolve, last === -1 ? 0 : 16));
    if (bridge.version === last) return;
    last = bridge.version;
  }
}

/** The closed places on the page now: items of a `reveals` component that aren't open. Disabled items and places inside
 * data-agent-confirm stay closed unless the step names them (`named`). */
export function closedPlaces(vs: View[], named: string[] = []): Place[] {
  const out: Place[] = [];
  for (const v of vs) {
    if (!v.spec.reveals || v.spec.disabled) continue;
    if (v.spec.state && "open" in v.spec.state) {
      // A collapsible: one place, its own content.
      if (!v.spec.state.open && (!v.confirm || named.some((w) => words(v.label ?? "").includes(w)))) out.push({ ref: v.entry.ref, item: "", label: v.label ?? v.spec.kind, path: [...v.section, v.label ?? v.spec.kind] });
      continue;
    }
    const value = v.spec.state?.value;
    const open = new Set(Array.isArray(value) ? value.map(String) : value != null ? [String(value)] : []);
    for (const item of v.items ?? []) {
      if (open.has(item.value) || item.disabled) continue;
      if (v.confirm && !named.some((w) => words(item.label).includes(w))) continue;
      out.push({ ref: v.entry.ref, item: item.value, label: item.label, path: [...v.section, item.label] });
    }
  }
  return out;
}

const findView = (bridge: Bridge, ref: string) => visibleViews(bridge).find((v) => v.entry.ref === ref);

/** Opens a place with source "agent". Returns how to put it back. */
async function open(bridge: Bridge, place: Place): Promise<(() => Promise<void>) | undefined> {
  const v = findView(bridge, place.ref);
  if (!v) return undefined;
  const before = v.spec.state?.value;
  const call = (name: string, arg: unknown) => (v.run[name] as ((a: unknown) => unknown) | undefined)?.(arg);
  bridge.acting.add(v.entry.node);
  try {
    if (place.item === "") call("open", undefined);
    else if (Array.isArray(before)) call("open", place.item);
    else call("setValue", place.item);
  } finally {
    bridge.acting.delete(v.entry.node);
  }
  await settle(bridge);
  return async () => {
    const now = findView(bridge, place.ref);
    if (!now) return;
    bridge.acting.add(now.entry.node);
    try {
      if (place.item === "" || Array.isArray(before)) (now.run.close as ((a: unknown) => unknown) | undefined)?.(place.item);
      else (now.run.setValue as ((a: unknown) => unknown) | undefined)?.(before);
    } finally {
      bridge.acting.delete(now.entry.node);
    }
    await settle(bridge);
  };
}

const openingAction = (bridge: Bridge, place: Place): AgentAction | undefined => {
  const v = findView(bridge, place.ref);
  if (!v) return undefined;
  return { ref: v.entry.ref, component: v.spec.kind, action: "open", args: [place.item], ...(v.label ? { label: v.label } : {}), ...(v.confirm ? { confirm: v.confirm } : {}) };
};

export interface Look { place: Place; found: AgentComponent[]; labels: string[] }

/** Opens every closed place in turn (and the places each brings), reads what `look` picks out, and puts each back.
 * Returns what each place held, and an error when `allow` refused an opening or the budget ran out. */
export async function lookBehind(
  bridge: Bridge,
  decide: Decide,
  look: (vs: View[], place: Place) => AgentComponent[],
  named: string[] = [],
): Promise<{ looks: Look[]; error?: string; opened: number }> {
  const looks: Look[] = [];
  const seen = new Set<string>();
  let opened = 0;
  let error: string | undefined;
  // Top level: every closed place. Inside an opened place: only the places of components it brought (a tab's sections),
  // not its siblings (the other tabs).
  const walk = async (parent: string[], within?: Set<string>): Promise<void> => {
    const places = closedPlaces(visibleViews(bridge), named).filter((p) => !seen.has(`${p.ref}:${p.item}`) && (!within || within.has(p.ref)));
    for (const place of places) {
      if (opened >= PLACE_LIMIT || error) return;
      seen.add(`${place.ref}:${place.item}`);
      const action = openingAction(bridge, place);
      if (!action) continue;
      const refused = await decide(action);
      if (refused) { error = refused; return; }
      const before = new Set(visibleViews(bridge).map((v) => v.entry.ref));
      const back = await open(bridge, place);
      if (!back) continue;
      opened++;
      const full = { ...place, path: [...parent, place.label] };
      const fresh = visibleViews(bridge).filter((v) => !before.has(v.entry.ref));
      looks.push({ place: full, found: look(fresh, full), labels: labelsIn(fresh) });
      await walk(full.path, new Set(fresh.map((v) => v.entry.ref)));
      await back();
    }
  };
  bridge.looking = true;
  try {
    await walk([]);
  } finally {
    bridge.looking = false;
    // What a look put back (the tab a person was on) is on the page again, like before the look.
    for (const entry of bridge.entries.values()) entry.forLook = false;
    const live = new Set([...bridge.entries.values()].map((e) => e.ref));
    bridge.remembered = bridge.remembered.filter((r) => !live.has(r.ref));
  }
  return { looks, error, opened };
}

/** Opens a place path found by lookBehind again, outermost first, for the step to run there. */
export async function reopen(bridge: Bridge, decide: Decide, path: string[]): Promise<string | undefined> {
  for (let depth = 1; depth <= path.length; depth++) {
    const label = path[depth - 1];
    const place = closedPlaces(visibleViews(bridge), words(path.join(" "))).find((p) => norm(p.label) === norm(label));
    if (!place) continue;
    const action = openingAction(bridge, place);
    if (!action) continue;
    const refused = await decide(action);
    if (refused) return refused;
    await open(bridge, place);
  }
  return undefined;
}

/** What a place holds, for an error that lists it: its components' labels. */
export const labelsIn = (vs: View[]) => vs.map((v) => v.label ?? v.spec.kind).filter((l, i, all) => all.indexOf(l) === i);

/** Entries read behind a closed place: off the page now, with the place as their section. */
export function offPageEntries(vs: View[], place: Place): AgentComponent[] {
  return vs.map((v) => ({ ...describe(v), section: [...place.path.slice(0, -1), ...v.section.slice(-1)].join(" > ") || place.path.join(" > "), offPage: true as const, actions: [] }));
}

