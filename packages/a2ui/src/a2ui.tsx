/* HorizonUI for @a2ui/react: the HorizonUI catalog, the A2UI basic catalog drawn with HorizonUI, and a surface that wraps
 * the renderer in HorizonUI's theme and density. Data binding, actions, functions and validation are the renderer's. */
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Catalog, MessageProcessor, type ActionListener, type ComponentApi, type MessageProcessorOptions, type SurfaceModel } from "@a2ui/web_core";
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

/** A React implementation of one catalog component: the binder resolves its props, the HorizonUI view draws them. */
function implement(api: ComponentApi): ReactCatalogComponent {
  const name = api.name as ComponentName;
  // views[name] is the view of one component; TypeScript cannot narrow the union of views by a runtime name.
  const View = views[name] as (props: { p: Props; child: (ref: ChildRef | undefined) => ReactNode; a11yRef?: (el: Element | null) => void }) => ReactNode;
  if (!View) throw new Error(`@horizonloop/a2ui: no view for ${name}`);
  const actions = Object.keys(COMPONENT_META[name]?.actions ?? {});
  return createComponentImplementation(api, ({ props, buildChild, accessibilityRef }) => {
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
    return typeof resolved.weight === "number" ? <div style={{ flex: `${resolved.weight} 1 0%`, minWidth: 0 }}>{view}</div> : view;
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

/** A message processor that renders both catalogs with HorizonUI. `onAction` receives the user's actions for the agent. */
export function createHorizonProcessor(onAction?: ActionListener, options?: MessageProcessorOptions): MessageProcessor<ReactCatalogComponent> {
  return new MessageProcessor<ReactCatalogComponent>([horizonCatalog, horizonBasicCatalog], onAction, options);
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

/** One A2UI surface drawn with HorizonUI, in its own HorizonProvider. */
export function HorizonA2UISurface({ surface, theme, density, scale, className }: HorizonA2UISurfaceProps) {
  return (
    <HorizonProvider theme={theme} density={density} scale={scale} className={className}>
      <A2uiSurface surface={surface} />
    </HorizonProvider>
  );
}
