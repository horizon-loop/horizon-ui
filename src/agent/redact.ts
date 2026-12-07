/* Private values never leave the bridge: a password, a one-time code, a card field, or anything inside data-agent-secret
 * reads "[redacted]" once filled, in the snapshot, act's values and changes, error text and subscribe. */
import type { AgentNodeSpec } from "../lib/agentKey";

export const REDACTED = "[redacted]";

/** Private without a mark: password fields and one-time-code or card autocomplete. */
export function isSecret(el: Element | null, spec: AgentNodeSpec): boolean {
  if (spec.secret) return true;
  if (!el) return false;
  if (el.closest("[data-agent-secret]")) return true;
  if (el instanceof HTMLInputElement && el.type === "password") return true;
  const auto = el.getAttribute("autocomplete") ?? "";
  return auto.split(/\s+/).some((token) => token === "one-time-code" || token.startsWith("cc-"));
}

const filled = (value: unknown) => (Array.isArray(value) ? value.length > 0 : value != null && value !== "" && value !== false);

export function redactValue(value: unknown): unknown {
  return filled(value) ? REDACTED : value;
}

/** Replaces every secret value in a text (an error message) with "[redacted]". */
export function scrub(text: string, secrets: Iterable<unknown>): string {
  let out = text;
  for (const secret of secrets) {
    for (const s of Array.isArray(secret) ? secret : [secret]) {
      if (typeof s === "string" && s.length > 0) out = out.split(s).join(REDACTED);
    }
  }
  return out;
}
