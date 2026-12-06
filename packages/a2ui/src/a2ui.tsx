/* HorizonUI for @a2ui/react: the HorizonUI catalog, the A2UI basic catalog drawn with HorizonUI, and a surface that wraps
 * the renderer in HorizonUI's theme and density. Data binding, actions, functions and validation are the renderer's. */
import { Fragment, useCallback, useEffect, useState, type ReactNode } from "react";
import {
  A2uiValidationError, Catalog, MAX_DYNAMIC_CHILD_LIST_SIZE, MessageProcessor, mapErrorToRendererMessage,
  type ActionListener, type ComponentApi, type ExecutionContext, type MessageProcessorOptions, type ProcessableMessagePayload,
  type RendererErrorMessage, type SurfaceModel,
} from "@a2ui/web_core";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";
import { A2uiSurface, createComponentImplementation, type ReactCatalogComponent } from "@a2ui/react";
import { HorizonProvider, type Density, type Scale, type Theme } from "@horizonloop/ui";
import { COMPONENT_META, catalogDocument, type ChildRef, type ComponentName } from "./catalog.gen";
import { views } from "./views";

export const HORIZON_CATALOG_ID = "https://horizonui.dev/a2ui/v1/catalog.json";

type Props = Record<string, unknown>;

/** A child the binder resolved: a component id, or a templated instance with its data path. */
function childRef(ref: ChildRef): { id: string; basePath?: string } | undefined {
  if (typeof ref === "string") return { id: ref };
  if (ref && typeof ref === "object" && "id" in ref && typeof ref.id === "string") {
    return { id: ref.id, basePath: "basePath" in ref && typeof ref.basePath === "string" ? ref.basePath : undefined };
  }
  return undefined;
}

/** Public API for host pages: the renderer's host element of each component (`a2ui-react-<type>`, display: contents)
 * carries `data-a2ui-id` (the component id), `data-a2ui-type` (its catalog type) and `data-a2ui-path` (the data path its
 * bindings resolve against: `/` outside a template, `/items/2` for a templated instance). Set from a hidden marker
 * rendered as the host's child, because the host element belongs to @a2ui/react. */
function useHostIdentity(id: string, type: string, path: string) {
  return useCallback(
    (marker: HTMLTemplateElement | null) => {
      const host = marker?.parentElement;
      if (!host?.localName.startsWith("a2ui-react-")) return;
      host.setAttribute("data-a2ui-id", id);
      host.setAttribute("data-a2ui-type", type);
      host.setAttribute("data-a2ui-path", path);
    },
    [id, type, path],
  );
}

/** A React implementation of one catalog component: the binder resolves its props, the HorizonUI view draws them. */
function implement(api: ComponentApi): ReactCatalogComponent {
  const name = api.name as ComponentName;
  // views[name] is the view of one component; TypeScript cannot narrow the union of views by a runtime name.
  const View = views[name] as (props: { p: Props; child: (ref: ChildRef | undefined) => ReactNode; a11yRef?: (el: Element | null) => void }) => ReactNode;
  if (!View) throw new Error(`@horizonloop/a2ui: no view for ${name}`);
  const actions = Object.keys(COMPONENT_META[name]?.actions ?? {});
  return createComponentImplementation(api, ({ props, buildChild, accessibilityRef, context }) => {
    // `context` is the renderer's only source of the component's id and data path (deprecated for reading props).
    const hostRef = useHostIdentity(context.componentModel.id, context.componentModel.type, context.dataContext.path);
    const resolved = props as Props;
    const p: Props = { ...resolved };
    // Item actions (a node, a row, a hunk) carry their item as metadata.extensions.horizonui.
    for (const action of actions) {
      const fire = resolved[action];
      if (typeof fire === "function") {
        p[action] = (args?: Record<string, unknown>) => void fire(args ? { metadata: { extensions: { horizonui: args } } } : undefined);
      }
    }
    const child = (ref: ChildRef | undefined) => {
      const r = ref === undefined || ref === null ? undefined : childRef(ref);
      return r ? <Fragment key={`${r.id}@${r.basePath ?? ""}`}>{buildChild(r.id, r.basePath)}</Fragment> : null;
    };
    const view = <View p={p} child={child} a11yRef={accessibilityRef} />;
    // Basic components carry a flex weight inside a Row or Column; the renderer's host element is display: contents.
    return (
      <>
        {typeof resolved.weight === "number" ? <div style={{ flex: `${resolved.weight} 1 0%`, minWidth: 0 }}>{view}</div> : view}
        <template ref={hostRef} />
      </>
    );
  });
}

const basicFunctions = [...basicCatalog.functions.values()];
const document = Catalog.fromJson(catalogDocument);

/** The HorizonUI catalog (https://horizonui.dev/a2ui/v1/catalog.json), every component drawn with HorizonUI. */
export const horizonCatalog: Catalog<ReactCatalogComponent> = document.copyWith({
  components: [...document.components.values()].map(implement),
  functions: basicFunctions,
});

/** The A2UI basic catalog under its own id, drawn with HorizonUI, for agents that only know the basic catalog. */
export const horizonBasicCatalog: Catalog<ReactCatalogComponent> = basicCatalog.copyWith({
  components: [...basicCatalog.components.values()].map(implement),
});

/** Caps on one payload, checked before the renderer validates it. Validation (zod 3) collects an issue per failing array
 * element with no cap, so an oversized array from an agent could exhaust memory (GHSA-mrhx-c7xc-m3w5, unfixed in zod 3). */
export interface A2uiPayloadLimits {
  /** Longest array anywhere in the payload. Default 10 000, the renderer's own child-list cap. */
  maxArrayLength?: number;
  /** Most values (objects, arrays and leaves) in the payload. Default 200 000. */
  maxValues?: number;
}

/** Throws an A2UI validation error (code `PAYLOAD_TOO_LARGE`) when `payload` breaks `limits`; walks it without recursion
 * and stops at the first breach, so an oversized payload costs at most `maxValues` steps. */
function checkPayload(payload: unknown, { maxArrayLength = MAX_DYNAMIC_CHILD_LIST_SIZE, maxValues = 200_000 }: A2uiPayloadLimits): void {
  const tooLarge = (why: string) => new A2uiValidationError(why, undefined, "PAYLOAD_TOO_LARGE");
  const stack: unknown[] = [payload];
  let values = 1;
  while (stack.length) {
    const v = stack.pop();
    if (v === null || typeof v !== "object") continue;
    const items = Array.isArray(v) ? v : Object.values(v);
    if (Array.isArray(v) && v.length > maxArrayLength) throw tooLarge(`Array of ${v.length} items exceeds the limit of ${maxArrayLength}`);
    values += items.length;
    if (values > maxValues) throw tooLarge(`Payload has more than ${maxValues} values`);
    for (const item of items) stack.push(item);
  }
}

/** A MessageProcessor that refuses oversized payloads before they reach validation. */
class HorizonMessageProcessor extends MessageProcessor<ReactCatalogComponent> {
  constructor(onAction: ActionListener | undefined, private readonly opts: MessageProcessorOptions & { limits?: A2uiPayloadLimits } = {}) {
    super([horizonCatalog, horizonBasicCatalog], onAction, opts);
  }

  /** True when the payload fits; otherwise reports the error like the renderer does (throw, or errorHandler when `reportErrorsOnly`). */
  private fits(payload: unknown): boolean {
    try {
      checkPayload(payload, this.opts.limits ?? {});
      return true;
    } catch (err) {
      if (!this.opts.reportErrorsOnly) throw err;
      this.opts.errorHandler?.(mapErrorToRendererMessage(err));
      return false;
    }
  }

  override processMessages(messages: ProcessableMessagePayload, context?: ExecutionContext): void {
    if (this.fits(messages)) super.processMessages(messages, context);
  }

  override processMessagesWithErrors(messages: unknown, context?: ExecutionContext): RendererErrorMessage[] {
    try {
      checkPayload(messages, this.opts.limits ?? {});
    } catch (err) {
      return [mapErrorToRendererMessage(err)];
    }
    return super.processMessagesWithErrors(messages, context);
  }

  override async processMessagesAsync(messages: ProcessableMessagePayload, context?: ExecutionContext) {
    return this.fits(messages) ? super.processMessagesAsync(messages, context) : [];
  }
}

/** A message processor that renders both catalogs with HorizonUI. `onAction` receives the user's actions for the agent.
 * Payloads over `options.limits` (default: arrays of 10 000 items, 200 000 values) are rejected before validation. */
export function createHorizonProcessor(onAction?: ActionListener, options?: MessageProcessorOptions & { limits?: A2uiPayloadLimits }): MessageProcessor<ReactCatalogComponent> {
  return new HorizonMessageProcessor(onAction, options);
}

/** The surfaces a processor holds, kept current as the agent creates and deletes them. */
export function useA2uiSurfaces(processor: MessageProcessor<ReactCatalogComponent>): SurfaceModel<ReactCatalogComponent>[] {
  const [surfaces, setSurfaces] = useState(() => [...processor.model.surfacesMap.values()]);
  useEffect(() => {
    const sync = () => setSurfaces([...processor.model.surfacesMap.values()]);
    sync();
    const created = processor.onSurfaceCreated(sync);
    const deleted = processor.onSurfaceDeleted(sync);
    return () => {
      created.unsubscribe();
      deleted.unsubscribe();
    };
  }, [processor]);
  return surfaces;
}

export interface HorizonA2UISurfaceProps {
  surface: SurfaceModel<ReactCatalogComponent>;
  /** Defaults to the enclosing HorizonProvider's theme. */
  theme?: Theme;
  /** Defaults to the enclosing HorizonProvider's density. */
  density?: Density;
  /** Defaults to the enclosing HorizonProvider's scale (small, regular or large). */
  scale?: Scale;
  className?: string;
}

/** One A2UI surface drawn with HorizonUI, in its own HorizonProvider. The provider's element carries
 * `data-a2ui-surface` (the surface id), a public API for host pages; see the component attributes above. */
export function HorizonA2UISurface({ surface, theme, density, scale, className }: HorizonA2UISurfaceProps) {
  const surfaceRef = useCallback((el: HTMLDivElement | null) => {
    el?.setAttribute("data-a2ui-surface", surface.id);
  }, [surface.id]);
  return (
    <HorizonProvider ref={surfaceRef} theme={theme} density={density} scale={scale} className={className}>
      <A2uiSurface surface={surface} />
    </HorizonProvider>
  );
}
