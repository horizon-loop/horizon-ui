/* The three marks an app puts on its markup, with the same names as UI SDK's so markup works with both:
 *   data-agent-hidden          left out of snapshot, query and subscribe; a step naming it says to ask the person
 *   data-agent-confirm="…"     a person must make the change: without `allow` the step fails with "Needs a person"
 *   data-agent-secret          values inside read "[redacted]" once filled
 * Each covers the element and everything inside it. */
import type { AgentNodeSpec } from "../lib/agentKey";

const KNOWN: Record<string, true> = { "data-agent-hidden": true, "data-agent-confirm": true, "data-agent-secret": true };
const warned = new Set<string>();

/** The confirm text for a component: every `data-agent-confirm` around it, outermost first, joined with "; ", and its
 * guard while guards are on. */
export function confirmOf(el: Element | null, spec: AgentNodeSpec, guards: boolean): string | undefined {
  const texts: string[] = [];
  for (let e = el; e; e = e.parentElement) {
    const mark = e.getAttribute("data-agent-confirm");
    if (mark != null) texts.unshift(mark.trim() || "A person must confirm this.");
    if (dev()) warnMisspelled(e);
  }
  const guard = spec.kind === "ConfirmPopover" ? "Confirming needs a person." : spec.danger ? "A danger button: a person presses it." : undefined;
  if (guards && guard) texts.push(guard);
  return texts.length ? [...new Set(texts)].join("; ") : undefined;
}

// Bundlers replace process.env.NODE_ENV in an app's production build; the library declares it rather than depend on Node types.
declare const process: { env: { NODE_ENV?: string } };

function dev() {
  return typeof process === "undefined" || process.env.NODE_ENV !== "production";
}

/** Development builds: a `data-agent-*` attribute that is none of the three marks (`data-agent-confim`) is a typo that
 * would silently leave a control unguarded. */
function warnMisspelled(e: Element) {
  for (const { name } of e.attributes) {
    if (name.startsWith("data-agent-") && !KNOWN[name] && !warned.has(name)) {
      warned.add(name);
      console.warn(`HorizonUI agent bridge: "${name}" is not a mark. The marks are data-agent-hidden, data-agent-confirm and data-agent-secret.`);
    }
  }
}
