/* HorizonUI as an OpenUI component library (https://www.openui.com/docs/openui-lang), built from the same catalog as the A2UI
 * renderer: one OpenUI component per catalog component, with the catalog's props in OpenUI's positional order (required
 * first), drawn by the same HorizonUI views. Two-way props are reactive (bind them to a $variable); action props take
 * OpenUI actions. */
import { Fragment, type ReactNode } from "react";
import { z } from "zod/v4";
import {
  action as actionSchema, createLibrary, defineComponent, reactive, useFormName, useStateField, useTriggerAction,
  type ComponentRenderProps, type DefinedComponent, type Library,
} from "@openuidev/react-lang";
import { COMPONENT_META, FAMILIES, catalogDocument as doc, type ChildRef, type ComponentName, type Schema } from "./catalog.gen";
import { views } from "./views";

type Props = Record<string, unknown>;

/** Recursive types (a tree's nodes, a plan's sub-steps) are written out this many levels deep. */
const MAX_DEPTH = 4;

const COMMON: Record<string, () => z.ZodType> = {
  DynamicString: () => z.string(), DynamicNumber: () => z.number(), DynamicBoolean: () => z.boolean(), DynamicStringList: () => z.array(z.string()),
  DynamicValue: () => z.any(), ComponentId: () => z.any(), Child: () => z.any(), ChildList: () => z.array(z.any()), Action: () => actionSchema(),
};

/** The zod schema an OpenUI prop takes for a catalog JSON Schema: dynamic values are plain values (OpenUI binds through
 * $variables), child references are component nodes. */
function toZod(s: Schema, depth = 0): z.ZodType | undefined {
  if (s.$ref) {
    const name = s.$ref.slice(s.$ref.lastIndexOf("/") + 1);
    if (COMMON[name]) return COMMON[name]();
    if (s.$ref.startsWith("#/$defs/") && doc.$defs[name]) return depth >= MAX_DEPTH ? undefined : toZod(doc.$defs[name], depth + 1);
    return z.any();
  }
  if (s.oneOf) return toZod(s.oneOf[0], depth);
  if (s.allOf) return toZod(s.allOf.find((x) => x.properties) ?? s.allOf[0], depth);
  if (s.enum) {
    const strings = s.enum.filter((v) => typeof v === "string");
    return strings.length === s.enum.length ? z.enum(strings) : z.union(s.enum.map((v) => z.literal(v)));
  }
  switch (s.type) {
    case "string": return z.string();
    case "number": case "integer": return z.number();
    case "boolean": return z.boolean();
    case "array": {
      const item = s.items ? toZod(s.items, depth) : z.any();
      return z.array(item ?? z.any());
    }
    case "object": {
      if (!s.properties) return z.record(z.string(), z.any());
      const required = new Set<string>(s.required ?? []);
      const shape: Record<string, z.ZodType> = {};
      for (const [k, v] of Object.entries(s.properties)) {
        const t = toZod(v, depth);
        if (t) shape[k] = required.has(k) ? t : t.optional();
      }
      return s.additionalProperties === false ? z.object(shape) : z.looseObject(shape);
    }
  }
  return z.any();
}

function propsSchema(name: ComponentName, def: Schema): z.ZodObject {
  const obj = def.allOf?.find((x) => x.properties) ?? def;
  const required = new Set<string>(obj.required ?? []);
  const bound = new Set(COMPONENT_META[name].bound);
  const entries = Object.entries(obj.properties ?? {}).filter(([k]) => k !== "component" && k !== "weight");
  // OpenUI Lang passes props by position, in key order: required props first.
  entries.sort(([a], [b]) => Number(required.has(b)) - Number(required.has(a)));
  const shape: Record<string, z.ZodType> = {};
  for (const [prop, s] of entries) {
    let t = toZod(s) ?? z.any();
    if (bound.has(prop)) t = reactive(t);
    if (s.description) t = t.describe(s.description);
    shape[prop] = required.has(prop) ? t : t.optional();
  }
  return z.object(shape);
}

/** Two-way props as OpenUI state fields, so a $variable bound to them follows the user's input. */
function useBound(name: ComponentName, props: Props, statementId: string | undefined): Props {
  const out: Props = {};
  for (const prop of COMPONENT_META[name].bound) {
    // The bound props of a component are fixed, so the hooks run in the same order on every render.
    const field = useStateField(`${statementId ?? name}.${prop}`, props[prop]);
    out[prop] = field.value;
    out[`set${prop[0].toUpperCase()}${prop.slice(1)}`] = field.setValue;
  }
  return out;
}

function component(name: ComponentName, def: Schema): DefinedComponent {
  // views[name] is the view of one component; TypeScript cannot narrow the union of views by a runtime name.
  const View = views[name] as (props: { p: Props; child: (ref: ChildRef | undefined) => ReactNode }) => ReactNode;
  const actions = COMPONENT_META[name].actions;
  function Render({ props, renderNode, statementId }: ComponentRenderProps<Props>) {
    const trigger = useTriggerAction();
    const formName = useFormName();
    const p: Props = { ...props, ...useBound(name, props, statementId) };
    for (const prop of Object.keys(actions)) {
      const plan = props[prop];
      if (plan === undefined || plan === null) continue;
      // The value is the model's action, which OpenUI parsed against its own action schema (`actionSchema()` above).
      const action = plan as Parameters<typeof trigger>[2];
      p[prop] = (args?: Record<string, unknown>) => void trigger(`${name}.${prop}${args ? ` ${JSON.stringify(args)}` : ""}`, formName, action);
    }
    const child = (ref: ChildRef | undefined) => {
      if (ref === undefined || ref === null) return null;
      // An element node's component id keys it among its siblings.
      const key = typeof ref === "object" && "componentId" in ref && typeof ref.componentId === "string" ? ref.componentId : undefined;
      return <Fragment key={key}>{renderNode(ref)}</Fragment>;
    };
    return <View p={p} child={child} />;
  }
  return defineComponent({ name, description: def.description ?? name, props: propsSchema(name, def), component: Render });
}

const components = FAMILIES.flatMap((f) => f.components.map((name) => component(name, doc.components[name])));

/** The HorizonUI component library for OpenUI Lang. The model's program starts with `root = Column([...])`. */
export const horizonOpenUILibrary: Library = createLibrary({
  components,
  componentGroups: FAMILIES.map((f) => ({ name: f.family, components: [...f.components] })),
  root: "Column",
});
