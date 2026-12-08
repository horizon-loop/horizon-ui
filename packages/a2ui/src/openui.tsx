/* HorizonUI as an OpenUI component library (https://www.openui.com/docs/openui-lang), built from the same catalog as the A2UI
 * renderer: one OpenUI component per catalog component, with the catalog's props in OpenUI's positional order (required
 * first), drawn by the same HorizonUI views. Two-way props are reactive (bind them to a $variable); action props take
 * OpenUI actions; inputs that take A2UI checks take OpenUI validation rules instead, as their last prop. */
import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { z } from "zod/v4";
import {
  Renderer, action as actionSchema, createLibrary, defineComponent, parseStructuredRules, reactive, useFormName, useFormValidation,
  useIsStreaming, useStateField, useTriggerAction, validate, type ComponentRenderProps, type DefinedComponent, type Library,
  type RendererProps,
} from "@openuidev/react-lang";
import { HorizonProvider, type Density, type Scale, type Theme } from "@horizonloop/ui";
import { COMPONENT_META, FAMILIES, catalogDocument as doc, type ChildRef, type ComponentName, type Schema } from "./catalog.gen";
import { views } from "./views";

type Props = Record<string, unknown>;

/** Recursive types (a tree's nodes, a plan's sub-steps) are written out this many levels deep. */
const MAX_DEPTH = 4;

/** Every HorizonUI component's ref: what a child slot takes. Filled once every component is defined (below), so the child
 * schemas build their union lazily. Each slot gets its own union, so the JSON Schema writes it as `anyOf` of component
 * `$ref`s (a shared one would become an anonymous `$defs` entry): the parser then reports a string or plain object in a
 * child slot as a type mismatch instead of drawing it as text. */
let componentRefs: z.core.$ZodType[] = [];
const childNode = () => z.lazy(() => z.union(componentRefs));

const COMMON: Record<string, () => z.ZodType> = {
  DynamicString: () => z.string(), DynamicNumber: () => z.number(), DynamicBoolean: () => z.boolean(), DynamicStringList: () => z.array(z.string()),
  DynamicValue: () => z.any(), ComponentId: childNode, Child: childNode, ChildList: () => z.array(childNode()), Action: () => actionSchema(),
};

/** OpenUI's validation rules (language.md, section 5.4), the OpenUI form of an A2UI input's `checks`. */
const rulesSchema = () => z.object({
  required: z.boolean().optional(), email: z.boolean().optional(), url: z.boolean().optional(), numeric: z.boolean().optional(),
  minLength: z.number().optional(), maxLength: z.number().optional(), min: z.number().optional(), max: z.number().optional(),
  pattern: z.string().optional(),
}).describe("Validation rules, e.g. { required: true, maxLength: 24 }: required, email, url, numeric, minLength, maxLength, min, max, pattern. The first failing rule shows its error once the user has changed the value.");

/** Inputs whose catalog entry takes A2UI checks; Button takes them too, but a button has no value to validate. */
const takesRules = (name: ComponentName, def: Schema) => name !== "Button" && !!def.allOf?.some((x) => x.$ref?.endsWith("/Checkable"));
const NO_RULES: ReturnType<typeof parseStructuredRules> = [];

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
    if (s.description) t = t.describe(s.description);
    if (!required.has(prop)) t = t.optional();
    // reactive() marks the schema it is given: last, so the field's own schema carries it. lang-core reads the mark there,
    // both to print `$binding<…>` in the signature and to keep a `$variable` bound instead of evaluating it.
    shape[prop] = bound.has(prop) ? reactive(t) : t;
  }
  if (takesRules(name, def)) shape.rules = rulesSchema().optional();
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
  const checked = takesRules(name, def) ? COMPONENT_META[name].bound[0] : undefined;
  // views[name] is the view of one component; TypeScript cannot narrow the union of views by a runtime name.
  const View = views[name] as (props: { p: Props; child: (ref: ChildRef | undefined) => ReactNode }) => ReactNode;
  const actions = COMPONENT_META[name].actions;
  function Render({ props, renderNode, statementId }: ComponentRenderProps<Props>) {
    const trigger = useTriggerAction();
    const formName = useFormName();
    // A program passes skipped positional props as `null`; the views take an absent prop's default only for undefined
    // (TextField's `size = "md"`), so a null would draw a field with no height. Drop them, as the native clients do.
    const given: Props = {};
    for (const [key, value] of Object.entries(props)) if (value !== null) given[key] = value;
    const p: Props = { ...given, ...useBound(name, props, statementId) };
    // Validation rules: inside a form that validates (a host's), the form owns the errors; otherwise the field shows the
    // first failing rule once the user has changed its value. Hooks run on every render, rules or not.
    const rules = useMemo(() => (checked ? parseStructuredRules(props.rules) : NO_RULES), [props.rules]);
    const form = useFormValidation();
    const streaming = useIsStreaming();
    const [touched, setTouched] = useState(false);
    const field = `${statementId ?? name}.${checked}`;
    const value = checked ? p[checked] : undefined;
    useEffect(() => {
      if (!checked || !rules.length || !form || streaming) return undefined;
      form.registerField(field, rules, () => value);
      return () => form.unregisterField(field);
    }, [form, streaming, field, rules, value]);
    if (checked && rules.length) {
      const setter = `set${checked[0].toUpperCase()}${checked.slice(1)}`;
      const set = p[setter] as (v: unknown) => void;
      p[setter] = (v: unknown) => { setTouched(true); form?.clearFieldError(field); set(v); };
      const error = form ? form.getFieldError(field) : touched ? validate(value, rules) : undefined;
      p.isValid = !error;
      p.validationErrors = error ? [error] : undefined;
    }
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
componentRefs = components.map((c) => c.ref);

/** The HorizonUI component library for OpenUI Lang. The model's program starts with `root = Column([...])`.
 * Its components need a `HorizonProvider` above them (tooltips, theme, density, scale): render with
 * `HorizonOpenUIRenderer`, or put OpenUI's own `Renderer` inside a `HorizonProvider`. */
export const horizonOpenUILibrary: Library = createLibrary({
  components,
  componentGroups: FAMILIES.map((f) => ({ name: f.family, components: [...f.components] })),
  root: "Column",
});

export interface HorizonOpenUIRendererProps extends Omit<RendererProps, "library"> {
  /** Defaults to the enclosing HorizonProvider's theme. */
  theme?: Theme;
  /** Defaults to the enclosing HorizonProvider's density. */
  density?: Density;
  /** Defaults to the enclosing HorizonProvider's scale. */
  scale?: Scale;
  className?: string;
}

/** OpenUI's `Renderer` with `horizonOpenUILibrary`, inside its own HorizonProvider (the library's components need one). */
export function HorizonOpenUIRenderer({ theme, density, scale, className, ...props }: HorizonOpenUIRendererProps) {
  return (
    <HorizonProvider theme={theme} density={density} scale={scale} className={className}>
      <Renderer library={horizonOpenUILibrary} {...props} />
    </HorizonProvider>
  );
}
