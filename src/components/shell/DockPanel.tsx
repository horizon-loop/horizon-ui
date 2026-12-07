import { useId } from "react";
import type { ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { useControllable } from "../../lib/useControllable";
import * as Icons from "../../icons/index";
import { IconButton } from "../actions/IconButton";
import { Tree } from "../data/Tree";
import { TabPanel, Tabs } from "../overlays/Tabs";
import { useFramePanel } from "./frameContext";
import { isDemo } from "../../lib/demo";

export interface DockPanelTab { id: string; label: string; count?: number }
export interface DockPanelProps {
  title?: ReactNode;
  tabs?: DockPanelTab[];
  activeTab?: string;
  defaultActiveTab?: string;
  onActiveTabChange?: (id: string) => void;
  /** Replaces the default header buttons (Reveal, Collapse, Hide). */
  actions?: ReactNode;
  children?: ReactNode;
  /** Called by the default Hide button. Inside an AppFrame slot the slot also collapses. */
  onHide?: () => void;
  className?: string;
  ref?: Ref<HTMLElement>;
}

/** Floating tool-window panel: header with title and actions, optional underline tabs, scrolling body. Needs HorizonProvider.
 *
 * @example
 * ```tsx
 * <>
 *   <DockPanel className="w-72" />
 *   <DockPanel className="flex-1" title="Issues" defaultActiveTab="file" tabs={[{ id: "file", label: "This file", count: 3 }, { id: "project", label: "All files", count: 7 }]}>
 *     <ProblemsList className="h-full" />
 *   </DockPanel>
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/dock-panel.md}
 */
export function DockPanel(props: DockPanelProps) {
  const demo = isDemo(props, ["onHide"]);
  const {
    title = demo ? "Files" : undefined, tabs, activeTab, defaultActiveTab, onActiveTabChange, actions, children = demo ? <Tree /> : undefined, onHide, className, ref,
  } = props;
  const [tab, setTab] = useControllable<string>({ value: activeTab, defaultValue: defaultActiveTab ?? tabs?.[0]?.id ?? "", onChange: onActiveTabChange });
  const frame = useFramePanel();
  const inFrame = frame !== null;
  const titleId = useId();
  return (
    <section
      ref={ref}
      aria-labelledby={titleId}
      className={cn("flex min-h-0 min-w-0 flex-col overflow-hidden", inFrame ? "h-full flex-1" : "rounded-hz-card bg-hz-panel shadow-hz-1", className)}
    >
      <header className="flex h-10 shrink-0 items-center gap-1 pl-3.5 pr-2">
        <h2 id={titleId} className="text-hz-sm font-semibold text-hz-fg">{title}</h2>
        <span className="flex-1" />
        {actions ?? (
          <>
            {demo && <IconButton size="sm" icon={<Icons.Locate />} label="Reveal" />}
            {demo && <IconButton size="sm" icon={<Icons.Collapse />} label="Collapse" />}
            <IconButton size="sm" icon={<Icons.Minus />} label="Hide" onClick={() => { onHide?.(); frame?.hide(); }} />
          </>
        )}
      </header>
      {tabs && tabs.length > 0 ? (
        <Tabs
          variant="underline" size="sm" aria-label={typeof title === "string" ? `${title} views` : "Views"}
          items={tabs.map((t) => ({ value: t.id, label: t.label, count: t.count }))}
          value={tab} onValueChange={(v) => setTab(v)}
          className="min-h-0 flex-1 gap-0 [&>[role=tablist]]:shrink-0 [&>[role=tablist]]:px-2.5"
        >
          {/* Every tab has a panel so each aria-controls resolves. The body lives in one stable panel (key "body") whose
              value follows the active tab, so switching tabs never remounts it (tree expansion, scroll survive). */}
          <TabPanel key="body" value={tab} forceMount className="hz-scrollbar min-h-0 flex-1 overflow-auto rounded-none text-hz-base text-hz-fg">
            {children}
          </TabPanel>
          {tabs.filter((t) => t.id !== tab).map((t) => (
            <TabPanel key={t.id} value={t.id} forceMount hidden className="hidden">{null}</TabPanel>
          ))}
        </Tabs>
      ) : (
        <div className="hz-scrollbar min-h-0 flex-1 overflow-auto">{children}</div>
      )}
    </section>
  );
}
