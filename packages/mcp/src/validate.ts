/* A2UI validation the way scripts/a2ui-scenarios-check.ts does it: every message through @horizonloop/a2ui's processor
 * (both catalogs, HorizonUI and basic), one at a time so each rejection names its message. Strict validation checks
 * every literal prop against the catalog and rejects dangling references and orphans. Loaded on first use: it bundles
 * the renderer, React included. */
import { STRICT_VALIDATION } from "@a2ui/web_core";
import type { ProcessableMessagePayload } from "@a2ui/web_core";
import { createHorizonProcessor } from "@horizonloop/a2ui";
import { isRecord, messageKind } from "./messages";

export interface A2uiProblem {
  /** 1-based position in the input. */
  message: number;
  kind?: string;
  surfaceId?: string;
  componentId?: string;
  component?: string;
  error: string;
  /** Props the validator flagged, as JSON pointers into the component. */
  fields: string[];
}

export interface A2uiReport {
  messages: number;
  surfaces: string[];
  problems: A2uiProblem[];
}

export function validateMessages(messages: unknown[], strict: boolean): A2uiReport {
  const processor = createHorizonProcessor(undefined, strict ? { validationConfig: STRICT_VALIDATION } : undefined);
  const problems: A2uiProblem[] = [];
  messages.forEach((m, i) => {
    try {
      processor.processMessages([m] as ProcessableMessagePayload);
    } catch (e) {
      problems.push(problem(m, i + 1, e));
    }
  });
  return { messages: messages.length, surfaces: [...processor.model.surfacesMap.keys()], problems };
}

function problem(m: unknown, n: number, e: unknown): A2uiProblem {
  const kind = messageKind(m);
  const body = kind && isRecord(m) && isRecord(m[kind]) ? m[kind] : undefined;
  // The validator lists a prop's issue once per alternative of its union type ("action: Expected object…" four times).
  const error = [...new Set((e instanceof Error ? e.message : String(e)).split("; "))].join("; ");
  const out: A2uiProblem = { message: n, kind, error, fields: [] };
  if (typeof body?.surfaceId === "string") out.surfaceId = body.surfaceId;
  if (!isRecord(e)) return out;
  // Component errors point into the message ("/components/1/component"): name the component by its id.
  const at = typeof e.path === "string" ? /^\/components\/(\d+)/.exec(e.path) : null;
  const components = body && Array.isArray(body.components) ? body.components : [];
  const c: unknown = at ? components[Number(at[1])] : undefined;
  if (isRecord(c)) {
    if (typeof c.id === "string") out.componentId = c.id;
    if (typeof c.component === "string") out.component = c.component;
  }
  if (Array.isArray(e.details)) {
    for (const d of e.details) if (isRecord(d) && typeof d.path === "string" && !out.fields.includes(d.path)) out.fields.push(d.path);
  }
  return out;
}
