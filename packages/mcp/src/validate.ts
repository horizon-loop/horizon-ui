/* A2UI validation the way scripts/a2ui-scenarios-check.ts does it: every message through @horizonloop/a2ui's processor
 * (both catalogs, HorizonUI and basic), one at a time so each rejection names its message. Strict validation checks
 * every literal prop and component type against the catalog and rejects dangling references, orphans and a missing
 * root; relaxed allows only those three, which a surface streamed in parts passes through.
 *
 * The processor stops at a message's first fault and words union failures badly, so a rejected message is looked at
 * again, fault by fault: its own fields (explainMessage), each of its components on its own with every failing prop
 * explained from the catalog schema (explainProp), and the tree it leaves (structureFaults). Then the whole sequence
 * runs once more, with those faults repaired and the tree checks off, for what is left (a cycle, a child a container
 * does not accept, a surface sent twice). Valid input costs one pass. Loaded on first use: it bundles the renderer,
 * React included. */
import { STRICT_VALIDATION } from "@a2ui/web_core";
import type { ProcessableMessagePayload } from "@a2ui/web_core";
import {
  catalogFor, catalogPropNames, createHorizonProcessor, explainMessage, explainProp, horizonBasicCatalog, horizonCatalog,
  repairMessage, standInProp, structureFaults, type MessageFault,
} from "@horizonloop/a2ui";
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
// Relaxed validation, and each component on its own: props and types judged as strictly, but not the references to and
// from it (a surface streamed in parts has orphans, dangling children and no root yet).
const STREAMING = { ...STRICT_VALIDATION, allowOrphanComponents: true, allowDanglingReferences: true, allowMissingRoot: true };
// The second pass: the tree and unknown types are already reported, so the processor looks past them.
const PAST_REPORTED = { ...STREAMING, allowUnknownElements: true };

export function validateMessages(messages: unknown[], strict: boolean): A2uiReport {
  const processor = createHorizonProcessor(undefined, { validationConfig: strict ? STRICT_VALIDATION : STREAMING });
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

  // Each rejected message, fault by fault: its own fields, its components' props, the tree it leaves.
  const catalogOf = surfaceCatalogs(messages);
  const tree = strict ? structureFaults(messages, CATALOGS) : new Map<number, MessageFault[]>();
  const byMessage = new Map<number, A2uiProblem[]>();
  const patched = structuredClone(messages);
  for (const i of rejected.keys()) {
    const m = messages[i];
    const own = explainMessage(m, CATALOGS);
    // A repaired message lets the second pass check the rest of the sequence (an updateComponents after a faulty
    // createSurface would otherwise only say its surface does not exist).
    if (own.length) patched[i] = repairMessage(patched[i], CATALOGS);
    const props = propProblems(m, i + 1, catalogOf);
    standIn(patched[i], props, catalogOf);
    byMessage.set(i, byComponent([...own.map((f) => fault(m, i + 1, f)), ...props, ...(tree.get(i) ?? []).map((f) => fault(m, i + 1, f))]));
  }

  const again = createHorizonProcessor(undefined, { validationConfig: PAST_REPORTED });
  let reported = false;
  messages.forEach((m, i) => {
    let error: unknown;
    try {
      again.processMessages([patched[i]] as ProcessableMessagePayload);
    } catch (e) {
      error = e;
    }
    const found = byMessage.get(i) ?? [];
    if (error !== undefined) {
      const p = problem(m, i + 1, error);
      if (!restates(p, found)) found.push(p);
    } else if (rejected.has(i) && !found.length && !reported) {
      // Rejected for a reason none of the checks names, and not as a consequence of an earlier fault: the renderer's words.
      found.push(problem(m, i + 1, rejected.get(i)));
    }
    if (found.length > MAX_PER_MESSAGE) {
      const more = found.length - MAX_PER_MESSAGE;
      found.splice(MAX_PER_MESSAGE, more, { message: i + 1, kind: found[0].kind, surfaceId: found[0].surfaceId, error: `and ${more} more`, omitted: more });
    }
    reported ||= found.length > 0;
    report.problems.push(...found);
  });
  return report;
}

/** A shared check's fault as a problem of message `n`. */
function fault(m: unknown, n: number, f: MessageFault): A2uiProblem {
  const kind = messageKind(m);
  const body = kind && isRecord(m) && isRecord(m[kind]) ? m[kind] : undefined;
  const out: A2uiProblem = { message: n, kind, error: f.message, path: f.path };
  if (typeof body?.surfaceId === "string") out.surfaceId = body.surfaceId;
  if (f.componentId !== undefined) out.componentId = f.componentId;
  if (f.component !== undefined) out.component = f.component;
  return out;
}

/** The component index a problem's path points into, -1 for the message itself. */
const componentIndex = (p: A2uiProblem) => Number(/^\/(?:createSurface|updateComponents)\/components\/(\d+)/.exec(p.path ?? "")?.[1] ?? -1);

/** Problems in the order of the message: its own fields first, then component by component (a stable sort). */
const byComponent = (problems: A2uiProblem[]) => problems.sort((a, b) => componentIndex(a) - componentIndex(b));

/** Whether the processor's error says again what a listed problem says: at, under or above its path, or a component
 * already listed failing again (an unknown type, which no stand-in fixes). */
function restates(p: A2uiProblem, found: A2uiProblem[]): boolean {
  return found.some((f) => (p.path !== undefined && f.path !== undefined && (p.path === f.path || p.path.startsWith(`${f.path}/`) || f.path.startsWith(`${p.path}/`)))
    || (p.componentId !== undefined && f.componentId === p.componentId && (/^Validation failed for component/.test(p.error) || /\/component$/.test(p.path ?? ""))));
}

/** Valid stand-ins in `m` for the props `props` reports, so the second pass gets past these components. */
function standIn(m: unknown, props: A2uiProblem[], catalogOf: Map<string, string>) {
  const list = componentList(m);
  if (!list) return;
  const catalog = catalogFor(CATALOGS, list.surfaceId && catalogOf.get(list.surfaceId));
  for (const p of props) {
    const at = p.path ? new RegExp(`^/${list.key}/components/(\\d+)/([^/]+)`).exec(p.path) : null;
    const c = at ? list.components[Number(at[1])] : undefined;
    const prop = at ? at[2].replace(/~1/g, "/").replace(/~0/g, "~") : "";
    if (!isRecord(c) || prop === "id" || prop === "component") continue;
    const value = typeof c.component === "string" ? standInProp(catalog, c.component, prop) : undefined;
    if (value === undefined) delete c[prop];
    else c[prop] = value;
  }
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

/** Every bad prop of every component in message `n`, each with its path and what the catalog expects: each component
 * on its own, as strictly in relaxed mode (an unknown type included). Components are judged against their surface's
 * catalog, or HorizonUI's when the surface names one the renderer lacks (reported on its createSurface). */
function propProblems(m: unknown, n: number, catalogOf: Map<string, string>): A2uiProblem[] {
  const list = componentList(m);
  if (!list) return [];
  const catalog = catalogFor(CATALOGS, list.surfaceId && catalogOf.get(list.surfaceId));
  const out: A2uiProblem[] = [];
  list.components.forEach((c, j) => {
    if (!isRecord(c)) return;
    const isolated = createHorizonProcessor(undefined, { validationConfig: STREAMING });
    try {
      isolated.processMessages([
        { version: "1.0", createSurface: { surfaceId: "check", catalogId: catalog.id } },
        { version: "1.0", updateComponents: { surfaceId: "check", components: [c] } },
      ] as ProcessableMessagePayload);
      return;
    } catch (e) {
      const base = `/${list.key}/components/${j}`;
      const type = typeof c.component === "string" ? c.component : undefined;
      const who = { message: n, kind: list.key, surfaceId: list.surfaceId, componentId: typeof c.id === "string" ? c.id : undefined, component: type };
      const known = type ? catalogPropNames(catalog, type) : undefined;
      const failing = isRecord(e) && Array.isArray(e.details)
        ? [...new Set(e.details.flatMap((d) => (isRecord(d) && typeof d.path === "string" ? [d.path.split("/")[1] ?? ""] : [])))]
        : [];
      if (!known || !type || !failing.length || failing.some((p) => !p)) {
        // No schema to read (an unknown type), or an error about the component as a whole: the renderer's words, with
        // its path moved from the one-component check message to this one.
        const at = isRecord(e) && typeof e.path === "string" ? e.path.replace(/^\/components\/0/, "") : "";
        out.push({ ...who, error: e instanceof Error ? e.message : String(e), path: base + at });
        return;
      }
      const before = out.length;
      for (const p of failing) {
        const issues = explainProp(catalog, type, p, c[p], `${base}/${p}`);
        if (issues) out.push(...issues.map((x) => ({ ...who, error: x.message, path: x.path })));
        else out.push({ ...who, error: `"${p}" is not a prop of ${type}; its props: ${known.join(", ")}`, path: `${base}/${p}` });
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
  // The renderer's paths start at the message ("/version"), or at its update ("/components/1/component", "/surfaceId").
  if (typeof e.path === "string" && kind) out.path = e.path === "/version" || e.path.startsWith(`/${kind}/`) ? e.path : `/${kind}${e.path}`;
  const at = typeof e.path === "string" ? /^(?:\/[^/]+)?\/components\/(\d+)/.exec(e.path) : null;
  const components = body && Array.isArray(body.components) ? body.components : [];
  const c: unknown = at ? components[Number(at[1])] : undefined;
  if (isRecord(c)) {
    if (typeof c.id === "string") out.componentId = c.id;
    if (typeof c.component === "string") out.component = c.component;
  }
  return out;
}
