/* A2UI validation the way scripts/a2ui-scenarios-check.ts does it: every message through @horizonloop/a2ui's processor
 * (both catalogs, HorizonUI and basic), one at a time so each rejection names its message. Strict validation checks
 * every literal prop against the catalog and rejects dangling references and orphans.
 *
 * The processor stops at a message's first fault and words union failures badly, so a rejected message is looked at
 * again: each of its components on its own, every failing prop explained from the catalog schema (explain.ts), then the
 * whole sequence once more without those props, for the faults they hid (a dangling child, a missing root). Valid input
 * costs one pass. Loaded on first use: it bundles the renderer, React included. */
import { RELAXED_VALIDATION, STRICT_VALIDATION } from "@a2ui/web_core";
import type { ValidationConfig } from "@a2ui/web_core";
import type { ProcessableMessagePayload } from "@a2ui/web_core";
import { createHorizonProcessor, horizonBasicCatalog, horizonCatalog, HORIZON_CATALOG_ID } from "@horizonloop/a2ui";
import { explain, standIn, type Schema } from "./explain";
import { isRecord, messageKind } from "./messages";

export interface A2uiProblem {
  /** 1-based position in the input. */
  message: number;
  kind?: string;
  surfaceId?: string;
  componentId?: string;
  component?: string;
  error: string;
  /** JSON Pointer into the message to the faulty value, when there is one: `/updateComponents/components/0/action/risk`. */
  path?: string;
  /** Set on the line that stands for the problems past MAX_PER_MESSAGE: how many it stands for. */
  omitted?: number;
}

export interface A2uiReport {
  messages: number;
  surfaces: string[];
  problems: A2uiProblem[];
}

/** Lines per message; past it, one "and N more" line. */
const MAX_PER_MESSAGE = 20;

const CATALOGS = [horizonCatalog, horizonBasicCatalog];
// Each component on its own: only its props are judged, not the references to and from it (and, relaxed, not whether
// its type is in the catalog).
const ISOLATED = { ...STRICT_VALIDATION, allowOrphanComponents: true, allowDanglingReferences: true, allowMissingRoot: true };

export function validateMessages(messages: unknown[], strict: boolean): A2uiReport {
  const config = strict ? { validationConfig: STRICT_VALIDATION } : undefined;
  const processor = createHorizonProcessor(undefined, config);
  const rejected = new Map<number, unknown>();
  messages.forEach((m, i) => {
    try {
      processor.processMessages([m] as ProcessableMessagePayload);
    } catch (e) {
      rejected.set(i, e);
    }
  });
  const report = { messages: messages.length, surfaces: [...processor.model.surfacesMap.keys()], problems: [] as A2uiProblem[] };
  if (!rejected.size) return report;

  // The rejected messages' components, prop by prop.
  const catalogOf = surfaceCatalogs(messages);
  const byMessage = new Map<number, A2uiProblem[]>();
  const patched = structuredClone(messages);
  for (const i of rejected.keys()) {
    const found = propProblems(messages[i], i + 1, catalogOf, strict ? ISOLATED : RELAXED_VALIDATION);
    if (!found.length) continue;
    byMessage.set(i, found);
    // With valid stand-ins for the faulty props, the second pass gets past these components to what they hid.
    const list = componentList(patched[i]);
    for (const p of found) {
      const at = p.path && list ? new RegExp(`^/${list.key}/components/(\\d+)/([^/]+)`).exec(p.path) : null;
      const c = at ? list!.components[Number(at[1])] : undefined;
      const prop = at ? at[2].replace(/~1/g, "/").replace(/~0/g, "~") : "";
      if (!isRecord(c) || prop === "id" || prop === "component") continue;
      const schema = typeof c.component === "string" ? shapeOf(c.component, catalogFor(list!.surfaceId, catalogOf))?.[prop] : undefined;
      const value = schema && standIn(schema);
      if (value === undefined) delete c[prop];
      else c[prop] = value;
    }
  }
  const again = byMessage.size ? createHorizonProcessor(undefined, config) : undefined;
  messages.forEach((m, i) => {
    let error = rejected.get(i);
    if (again) {
      try {
        again.processMessages([patched[i]] as ProcessableMessagePayload);
        error = undefined;
      } catch (e) {
        error = e;
      }
    }
    const found = byMessage.get(i) ?? [];
    if (error !== undefined) {
      const p = problem(m, i + 1, error);
      // A component already reported fails again in the second pass when no stand-in fits (an unknown type).
      const repeat = p.componentId !== undefined && found.some((f) => f.componentId === p.componentId)
        && (/^Validation failed for component/.test(p.error) || /\/component$/.test(p.path ?? ""));
      if (!repeat) found.push(p);
    }
    if (found.length > MAX_PER_MESSAGE) {
      const more = found.length - MAX_PER_MESSAGE;
      found.splice(MAX_PER_MESSAGE, more, { message: i + 1, kind: found[0].kind, surfaceId: found[0].surfaceId, error: `and ${more} more`, omitted: more });
    }
    report.problems.push(...found);
  });
  return report;
}

/** Each surface's catalog id, from its createSurface. */
function surfaceCatalogs(messages: unknown[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of messages) {
    const body = isRecord(m) ? m.createSurface : undefined;
    if (isRecord(body) && typeof body.surfaceId === "string" && typeof body.catalogId === "string") out.set(body.surfaceId, body.catalogId);
  }
  return out;
}

/** A message's components: inline in createSurface or in updateComponents, with the key they sit under. */
function componentList(m: unknown): { key: string; components: unknown[]; surfaceId?: string } | undefined {
  if (!isRecord(m)) return undefined;
  for (const key of ["updateComponents", "createSurface"]) {
    const body = m[key];
    if (isRecord(body) && Array.isArray(body.components)) {
      return { key, components: body.components, surfaceId: typeof body.surfaceId === "string" ? body.surfaceId : undefined };
    }
  }
  return undefined;
}

interface SurfaceCatalog {
  id: string;
  catalog: typeof horizonCatalog | undefined;
}

/** The catalog a surface uses, by its createSurface; HorizonUI's when unknown. */
function catalogFor(surfaceId: string | undefined, catalogOf: Map<string, string>): SurfaceCatalog {
  const id = (surfaceId && catalogOf.get(surfaceId)) || HORIZON_CATALOG_ID;
  return { id, catalog: CATALOGS.find((c) => c.id === id) };
}

/** A catalog component's props: its schema is a zod object. */
function shapeOf(type: string, { catalog }: SurfaceCatalog): Record<string, Schema> | undefined {
  return (catalog?.components.get(type)?.schema as unknown as Schema | undefined)?.shape;
}

/** Every bad prop of every component in message `n`, each with its path and what the catalog expects. */
function propProblems(m: unknown, n: number, catalogOf: Map<string, string>, isolatedConfig: ValidationConfig): A2uiProblem[] {
  const list = componentList(m);
  if (!list) return [];
  const where = catalogFor(list.surfaceId, catalogOf);
  const out: A2uiProblem[] = [];
  list.components.forEach((c, j) => {
    if (!isRecord(c)) return;
    const isolated = createHorizonProcessor(undefined, { validationConfig: isolatedConfig });
    try {
      isolated.processMessages([
        { version: "1.0", createSurface: { surfaceId: "check", catalogId: where.id } },
        { version: "1.0", updateComponents: { surfaceId: "check", components: [c] } },
      ] as ProcessableMessagePayload);
      return;
    } catch (e) {
      const base = `/${list.key}/components/${j}`;
      const type = typeof c.component === "string" ? c.component : undefined;
      const who = { message: n, kind: list.key, surfaceId: list.surfaceId, componentId: typeof c.id === "string" ? c.id : undefined, component: type };
      const shape = type ? shapeOf(type, where) : undefined;
      const props = isRecord(e) && Array.isArray(e.details)
        ? [...new Set(e.details.flatMap((d) => (isRecord(d) && typeof d.path === "string" ? [d.path.split("/")[1] ?? ""] : [])))]
        : [];
      if (!shape || !props.length || props.some((p) => !p)) {
        // No schema to read (an unknown type), or an error about the component as a whole: the renderer's words, with
        // its path moved from the one-component check message to this one.
        const at = isRecord(e) && typeof e.path === "string" ? e.path.replace(/^\/components\/0/, "") : "";
        out.push({ ...who, error: e instanceof Error ? e.message : String(e), path: base + at });
        return;
      }
      const before = out.length;
      for (const p of props) {
        if (p in shape) out.push(...explain(shape[p], c[p], `${base}/${p}`).map((x) => ({ ...who, error: x.message, path: x.path })));
        else out.push({ ...who, error: `"${p}" is not a prop of ${type}; its props: ${Object.keys(shape).join(", ")}`, path: `${base}/${p}` });
      }
      if (out.length === before) out.push({ ...who, error: e instanceof Error ? e.message : String(e), path: base });
    }
  });
  return out;
}

/** The renderer's own rejection of message `n`, naming the component it points at. */
function problem(m: unknown, n: number, e: unknown): A2uiProblem {
  const kind = messageKind(m);
  const body = kind && isRecord(m) && isRecord(m[kind]) ? m[kind] : undefined;
  // The validator lists a prop's issue once per alternative of its union type ("action: Expected object…" four times).
  const error = [...new Set((e instanceof Error ? e.message : String(e)).split("; "))].join("; ");
  const out: A2uiProblem = { message: n, kind, error };
  if (typeof body?.surfaceId === "string") out.surfaceId = body.surfaceId;
  if (!isRecord(e)) return out;
  // Component errors point into the message body ("/components/1/component"): name the component by its id.
  if (typeof e.path === "string" && kind) out.path = `/${kind}${e.path}`;
  const at = typeof e.path === "string" ? /^\/components\/(\d+)/.exec(e.path) : null;
  const components = body && Array.isArray(body.components) ? body.components : [];
  const c: unknown = at ? components[Number(at[1])] : undefined;
  if (isRecord(c)) {
    if (typeof c.id === "string") out.componentId = c.id;
    if (typeof c.component === "string") out.component = c.component;
  }
  return out;
}
