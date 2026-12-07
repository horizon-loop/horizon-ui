/* Which component a step means. A step names one by its ref ("c3"), by whole words of its label or row text ("Priya Shah"
 * for the menu on her row), by an item it offers ("Members" for the Members tab), or by its kind ("dialog"). A place may
 * come first, "Email > Deploy failures", when two sections hold the same label. Names match regardless of case and accents. */
import type { Bridge } from "./createAgent";
import { hasWords, norm, words } from "./names";
import { buttonsOf, views, type View } from "./snapshot";
import type { AgentStep } from "./types";

export interface Resolved { v: View; action: string; args: unknown[] }

const ALIASES: Record<string, string> = { click: "press" };
const LIST = 30;

const brief = (v: View) => `${v.entry.ref} ${v.label ?? v.spec.kind}${v.row && v.row !== v.label ? ` (${v.row.slice(0, 60)})` : ""}`;

/** Inside a place: every word of the place is in the names of the regions or components around it. */
function within(v: View, place: string[], all: View[]): boolean {
  if (!place.length) return true;
  const around = all.filter((o) => o !== v && o.el && v.el && o.el.contains(v.el)).flatMap((o) => [o.label ?? "", o.spec.kind]);
  const have = new Set(words([...v.section, ...around].join(" ")));
  return place.every((w) => have.has(w));
}

export function resolve(bridge: Bridge, step: AgentStep): Resolved | { error: string; ambiguous?: true } {
  const action = ALIASES[step.action] ?? step.action;
  const args = step.args ?? [];
  const all = views(bridge).filter((v) => v.shown);
  const visible = all.filter((v) => !v.hidden);
  const hiddenNote = (name: string) => `"${name}" is hidden from agents (data-agent-hidden): ask the person to do it.`;

  if (/^c\d+$/.test(step.ref)) {
    const v = visible.find((x) => x.entry.ref === step.ref);
    if (v) return { v, action, args };
    if (all.some((x) => x.entry.ref === step.ref)) return { error: hiddenNote(step.ref) };
    const gone = bridge.remembered.find((r) => r.ref === step.ref);
    if (gone) return { error: `${step.ref} ${gone.label ?? gone.component} isn't on the page now${gone.section ? ` (it was in ${gone.section})` : ""}: open what holds it first.` };
    return { error: `No component has the ref ${step.ref}. ${onPage(visible)}` };
  }

  const parts = step.ref.split(">").map((s) => s.trim()).filter(Boolean);
  const name = parts.pop() ?? step.ref;
  const place = words(parts.join(" "));
  const nameWords = words(name);
  const here = visible.filter((v) => within(v, place, visible));

  let found = here.filter((v) => hasWords(v.label, nameWords) || hasWords(v.row, nameWords));
  if (!found.length) {
    // An item the component offers: a tab, a section.
    const byItem = here.filter((v) => v.spec.items?.some((it) => norm(it.label) === norm(name) || it.value === name));
    if (byItem.length === 1 && !args.length) {
      const v = byItem[0];
      const item = v.spec.items!.find((it) => norm(it.label) === norm(name) || it.value === name)!;
      const verb = action === "press" || action === "select" ? (v.actions.includes("open") ? "open" : "setValue") : action;
      return { v, action: verb, args: [item.value] };
    }
    found = byItem.length ? byItem : here.filter((v) => norm(v.spec.kind) === norm(name));
  }
  if (!found.length && action === "press" && !args.length) {
    // A button's text inside an open overlay that takes press(text).
    const holders = here.filter((v) => v.actions.includes("press") && v.spec.overlay && v.el && buttonsOf(v.el).some((b) => norm(b) === norm(name)));
    if (holders.length === 1) return { v: holders[0], action: "press", args: [name] };
  }
  if (!found.length) {
    if (all.some((v) => v.hidden && (hasWords(v.label, nameWords) || hasWords(v.row, nameWords)))) return { error: hiddenNote(name) };
    return { error: `"${step.ref}" names nothing on the page${place.length ? ` in ${parts.join(" > ")}` : ""}. ${onPage(visible)}` };
  }
  if (found.length > 1) {
    const can = found.filter((v) => v.actions.includes(action) || action === "expect");
    if (can.length === 1) found = can;
    else {
      const list = found.slice(0, LIST).map(brief).join(", ");
      return { ambiguous: true, error: `"${step.ref}" names ${found.length} components: ${list}. Use a ref, or put the place first, like "Section > ${name}".` };
    }
  }
  return { v: found[0], action, args };
}

function onPage(vs: View[]): string {
  if (!vs.length) return "Nothing is registered on the page.";
  const names = vs.slice(0, LIST).map(brief);
  return `On the page: ${names.join(", ")}${vs.length > LIST ? `, and ${vs.length - LIST} more` : ""}.`;
}
