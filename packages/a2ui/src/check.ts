/* The faults of an A2UI 1.0 message sequence outside its components' props, worded like explainProp's: a message's own
 * fields (version, surfaceId, catalogId, unknown keys) and the tree its components build (a root, a component for every
 * child id, every component reachable from the root). The renderer's processor stops at the first of these; these report
 * every one, so a validator can list them with the props' faults. Used by @horizonloop/mcp's validate_a2ui and
 * @horizonloop/a2ui-agent's validate(). */
import { getComponentReferences, type Catalog } from "@a2ui/web_core";
import {
  AgentFunctionResponseMessageSchema, CallRendererFunctionMessageSchema, CreateSurfaceMessageSchema, DeleteSurfaceMessageSchema,
  UpdateComponentsMessageSchema, UpdateDataModelMessageSchema,
} from "@a2ui/web_core/v1_0";
import { explainValue, isPlainObject as isRecord, pointer, standInValue, unwrap, type ZodLike } from "./explain";

/** A fault at a JSON Pointer into its message (`/version`, `/updateComponents/components/0/children/1`), with the
 * component it belongs to when there is one. */
export interface MessageFault {
  path: string;
  message: string;
  componentId?: string;
  component?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- any component type: the checks read only ids and schemas.
type AnyCatalog = Catalog<any>;

/** The 1.0 messages by the update they carry, each with its schema. */
const KINDS: Record<string, ZodLike> = {
  createSurface: CreateSurfaceMessageSchema,
  updateComponents: UpdateComponentsMessageSchema,
  updateDataModel: UpdateDataModelMessageSchema,
  deleteSurface: DeleteSurfaceMessageSchema,
  callRendererFunction: CallRendererFunctionMessageSchema,
  agentFunctionResponse: AgentFunctionResponseMessageSchema,
} as unknown as Record<string, ZodLike>;
const ROOT_ID = "root";

const kindsOf = (m: Record<string, unknown>) => Object.keys(m).filter((k) => Object.hasOwn(KINDS, k));

/** The surface's catalog: the one its createSurface names, else (none named, or one the renderer lacks) the first. */
export function catalogFor(catalogs: readonly AnyCatalog[], catalogId: unknown): AnyCatalog {
  return catalogs.find((c) => c.id === catalogId) ?? catalogs[0];
}

/** Every fault of a message outside its components: no update or several, a version other than "1.0", a missing or
 * mistyped field, an unknown key, a catalog the renderer lacks. Paths start at the message: `/version`,
 * `/createSurface/catalogId`. A component's own faults are left to explainProp. */
export function explainMessage(message: unknown, catalogs: readonly AnyCatalog[]): MessageFault[] {
  if (!isRecord(message)) return [{ path: "", message: `expected a message object, got ${Array.isArray(message) ? "an array" : typeof message}` }];
  const kinds = kindsOf(message);
  if (kinds.length !== 1) {
    const names = Object.keys(KINDS).join(", ");
    return [{ path: "", message: kinds.length ? `one update per message, got ${kinds.join(", ")}` : `no update: a message carries one of ${names}, beside "version"` }];
  }
  const kind = kinds[0];
  const faults: MessageFault[] = explainValue(KINDS[kind], message, "").filter((f) => !f.path.startsWith(`/${kind}/components/`));
  const body = message[kind];
  if (kind === "createSurface" && isRecord(body) && typeof body.catalogId === "string" && !catalogs.some((c) => c.id === body.catalogId)) {
    faults.push({ path: "/createSurface/catalogId", message: `unknown catalog ${JSON.stringify(body.catalogId)}; this renderer has ${catalogs.map((c) => JSON.stringify(c.id)).join(", ")}` });
  }
  return faults;
}

/** The message with the faults explainMessage reports fixed, so the rest of a sequence can be checked past it: version
 * "1.0", unknown keys dropped, a faulty field replaced by a valid stand-in (or dropped when optional), an unknown catalog
 * replaced by the first. Components are kept as they are. A message with no single update comes back unchanged. */
export function repairMessage(message: unknown, catalogs: readonly AnyCatalog[]): unknown {
  if (!isRecord(message)) return message;
  const kinds = kindsOf(message);
  if (kinds.length !== 1) return message;
  const kind = kinds[0];
  const body = isRecord(message[kind]) ? message[kind] : {};
  const fields = unwrap(unwrap(KINDS[kind]).shape![kind]).shape ?? {};
  const fixed: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(fields)) {
    const value = key === "components" || (key in body && !explainValue(field, body[key], "").length) ? body[key] : standInValue(field);
    if (value !== undefined) fixed[key] = value;
  }
  if (kind === "createSurface" && fixed.catalogId !== undefined) fixed.catalogId = catalogFor(catalogs, fixed.catalogId).id;
  return { version: "1.0", [kind]: fixed };
}

interface Placed {
  type?: string;
  /** Child id and the field that holds it ("children[1]"). */
  refs: [string, string][];
  /** Message it last came in, and its pointer there. */
  message: number;
  at: string;
}

/** `children[1]` or `tabs[0].child` as a JSON Pointer under a component: `/children/1`, `/tabs/0/child`. */
const fieldPointer = (field: string) => field.replace(/\[(\d+)\]/g, ".$1").split(".").reduce<string>((p, k) => pointer(p, k), "");

/** The tree faults strict validation rejects, by message index: no component with id "root", a child id no component on
 * the surface has, and a component nothing under the root lists as a child. Each message that sends components is checked
 * on the surface it leaves, as the renderer checks it, with every component sent so far (an unknown type included). A
 * dangling child is reported where it is written; an orphan once per surface. */
export function structureFaults(messages: readonly unknown[], catalogs: readonly AnyCatalog[]): Map<number, MessageFault[]> {
  const out = new Map<number, MessageFault[]>();
  const surfaces = new Map<string, { catalog: AnyCatalog; components: Map<string, Placed>; orphans: Set<string> }>();
  messages.forEach((m, i) => {
    if (!isRecord(m)) return;
    const kinds = kindsOf(m);
    const kind = kinds.length === 1 ? kinds[0] : undefined;
    const body = kind ? m[kind] : undefined;
    if (!kind || !isRecord(body) || typeof body.surfaceId !== "string") return;
    const surfaceId = body.surfaceId;
    if (kind === "createSurface") surfaces.set(surfaceId, { catalog: catalogFor(catalogs, body.catalogId), components: new Map(), orphans: new Set() });
    if (kind === "deleteSurface") surfaces.delete(surfaceId);
    const surface = surfaces.get(surfaceId);
    if (!surface || !Array.isArray(body.components) || !body.components.length) return;

    const { components } = surface;
    const sent: string[] = [];
    body.components.forEach((c, j) => {
      if (!isRecord(c) || typeof c.id !== "string") return;
      const type = typeof c.component === "string" ? c.component : components.get(c.id)?.type;
      const refs = type ? [...getComponentReferences({ ...c, component: type }, surface.catalog.componentRefMap)] : [];
      components.set(c.id, { type, refs, message: i, at: `/${kind}/components/${j}` });
      sent.push(c.id);
    });

    const faults: MessageFault[] = [];
    if (!components.has(ROOT_ID)) faults.push({ path: `/${kind}/components`, message: `no component has id "${ROOT_ID}": a surface's tree starts at it` });
    for (const id of sent) {
      const c = components.get(id)!;
      for (const [child, field] of c.refs) {
        if (!components.has(child)) faults.push({ path: c.at + fieldPointer(field), componentId: id, component: c.type, message: `no component has id "${child}"` });
      }
    }
    if (components.has(ROOT_ID)) {
      const reached = new Set([ROOT_ID]);
      const queue = [ROOT_ID];
      while (queue.length) {
        for (const [child] of components.get(queue.pop()!)?.refs ?? []) {
          if (components.has(child) && !reached.has(child)) {
            reached.add(child);
            queue.push(child);
          }
        }
      }
      for (const [id, c] of components) {
        if (reached.has(id) || surface.orphans.has(id)) continue;
        surface.orphans.add(id);
        faults.push({
          path: c.message === i ? c.at : `/${kind}/components`,
          componentId: id,
          component: c.type,
          message: `not reachable from "${ROOT_ID}": no component in its tree lists "${id}" as a child`,
        });
      }
    }
    if (faults.length) out.set(i, faults);
  });
  return out;
}
