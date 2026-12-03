import { useRef, useState } from "react";
import type { KeyboardEvent, ReactNode, Ref } from "react";
import { cn } from "../../lib/cn";
import { setRefs } from "../../lib/setRefs";
import { useControllable } from "../../lib/useControllable";
import { SplitPane } from "../foundations/SplitPane";
import { DockBar } from "./DockBar";
import type { StripeItem } from "./DockBar";
import { DEMO_STRIPE_LEFT, DEMO_STRIPE_RIGHT } from "./fixtures";
import { DockPanel } from "./DockPanel";
import { CodeEditor } from "./CodeEditor";
import { EditorTabs } from "./EditorTabs";
import { PathBar } from "./PathBar";
import { ProblemsList } from "./ProblemsList";
import { StatusBar } from "./StatusBar";
import { Terminal } from "./Terminal";
import { TitleBar } from "./TitleBar";
import { FramePanelContext } from "./frameContext";
import { isDemo } from "../../lib/demo";

export interface AppFrameProps {
  /** Default: a TitleBar. */
  titleBar?: ReactNode;
  /** Default: the left DockBar. */
  leftStripe?: ReactNode;
  /** Default: the right DockBar with Apollo, Database and Build. */
  rightStripe?: ReactNode;
  /** Docked left tool window. Default: a Project DockPanel with the file tree; `null` hides it. */
  left?: ReactNode;
  /** Docked right tool window (an AI chat, for example). Omitted: a minimal Apollo panel that starts closed and opens from the Apollo stripe item; `null` never shows one. */
  right?: ReactNode;
  /** Docked bottom tool window under the editor. Omitted: a Console or Issues panel (per `bottomTool`) that starts closed and opens from the stripe; `null` never shows one. */
  bottom?: ReactNode;
  /** The editor area. Default: editor tabs, path bar and code editor. */
  children?: ReactNode;
  /** Default: a StatusBar. */
  statusBar?: ReactNode;
  /** Panel sizes in px (defaults 280 / 380 / 220). Controlled when passed; panels resize with their dividers and report through the callbacks. */
  leftWidth?: number;
  onLeftWidthChange?: (px: number) => void;
  rightWidth?: number;
  onRightWidthChange?: (px: number) => void;
  bottomHeight?: number;
  onBottomHeightChange?: (px: number) => void;
  /** Whether each docked panel is shown (it also needs content: `left` is never `null`, `right` and `bottom` are given). Defaults to open; `default*Open` sets the uncontrolled start.
   * The default dock bars follow these: a stripe item shows pressed while its panel is open and clicking it toggles the panel. */
  leftOpen?: boolean;
  defaultLeftOpen?: boolean;
  onLeftOpenChange?: (open: boolean) => void;
  rightOpen?: boolean;
  defaultRightOpen?: boolean;
  onRightOpenChange?: (open: boolean) => void;
  bottomOpen?: boolean;
  defaultBottomOpen?: boolean;
  onBottomOpenChange?: (open: boolean) => void;
  /** Which bottom tool the left stripe shows pressed ("console" or "issues"), and which default panel renders when `bottom` is omitted.
   * Pressing the other item reports through `onBottomToolChange`. When you pass your own `bottom`, switch its content from this state. */
  bottomTool?: BottomTool;
  defaultBottomTool?: BottomTool;
  onBottomToolChange?: (tool: BottomTool) => void;
  /** Every click on a stripe item of the default dock bars: `pressed` is whether it should now be open. Use it to wire items the frame does not map (History, Outline, Database, Build, Notifications). */
  onToolWindowPress?: (side: "left" | "right", id: string, pressed: boolean) => void;
  /** Default "100%"; the frame is never shorter than 480px. */
  height?: number | string;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

const PANEL = "flex min-h-0 min-w-0 flex-col overflow-hidden rounded-hz-card shadow-hz-1";

export type BottomTool = "console" | "issues";
const FOCUSABLE = ["a[href]", "button:not([disabled])", "input:not([disabled])", "select:not([disabled])", "textarea:not([disabled])", "[tabindex]", "[contenteditable=true]"]
  .map((s) => `${s}:not([tabindex="-1"])`).join(",");
/** Where F6 lands in a region: its roving tab stop when it has one, else the first focusable element. */
const entryPoint = (region: Element) => region.querySelector<HTMLElement>('[tabindex="0"]') ?? region.querySelector<HTMLElement>(FOCUSABLE);

/** Whole-window IDE shell: title bar, dock bars, floating tool-window panels on the canvas with 6px gaps, editor and status bar.
 * Left, right and bottom panels resize with SplitPane and slide in and out as they open and close.
 * The default dock bars drive them: left "Files" is the left panel, left "Console" and "Issues" are the bottom panel (`bottomTool` says which; with no
 * `bottom` prop the frame renders the matching default panel, otherwise switch your content from `bottomTool`), right "Apollo" is the right panel; other
 * items report through `onToolWindowPress`. Clicking a pressed item or a panel's Hide button closes its panel and returns focus to its stripe button.
 * Closed slots unmount their content (tree expansion, scroll and input state reset on reopen); hide a panel's state in your own store if you need it kept.
 * Stripes you pass in yourself keep full control. F6 and Shift+F6 move focus between the regions (title bar, stripes, panels, editor, status bar). Needs HorizonProvider.
 *
 * @example
 * ```tsx
 * <AppFrame />
 * ```
 * @see {@link https://horizonui.dev/docs/components/app-frame.md}
 */
export function AppFrame(props: AppFrameProps) {
  const demo = isDemo(props, ["leftWidth", "rightWidth", "bottomHeight", "leftOpen", "defaultLeftOpen", "rightOpen", "defaultRightOpen", "bottomOpen", "defaultBottomOpen", "bottomTool", "defaultBottomTool", "height"]);
  const {
    titleBar, leftStripe, rightStripe, left, right, bottom, children, statusBar,
    leftWidth, onLeftWidthChange, rightWidth, onRightWidthChange, bottomHeight, onBottomHeightChange,
    leftOpen, defaultLeftOpen, onLeftOpenChange, rightOpen, defaultRightOpen, onRightOpenChange, bottomOpen, defaultBottomOpen, onBottomOpenChange, bottomTool: bottomToolProp, defaultBottomTool, onBottomToolChange, onToolWindowPress,
    height = "100%", className, ref,
  } = props;
  const [lw, setLw] = useControllable({ value: leftWidth, defaultValue: 280, onChange: onLeftWidthChange });
  const [rw, setRw] = useControllable({ value: rightWidth, defaultValue: 380, onChange: onRightWidthChange });
  const [bh, setBh] = useControllable({ value: bottomHeight, defaultValue: 220, onChange: onBottomHeightChange });
  const rootRef = useRef<HTMLDivElement>(null);
  const [leftIsOpen, setLeftOpen] = useControllable({ value: leftOpen, defaultValue: defaultLeftOpen ?? true, onChange: onLeftOpenChange });
  const [rightIsOpen, setRightOpen] = useControllable({ value: rightOpen, defaultValue: defaultRightOpen ?? right !== undefined, onChange: onRightOpenChange });
  const [bottomIsOpen, setBottomOpen] = useControllable({ value: bottomOpen, defaultValue: defaultBottomOpen ?? bottom !== undefined, onChange: onBottomOpenChange });
  const [bottomTool, setBottomTool] = useControllable<BottomTool>({ value: bottomToolProp, defaultValue: defaultBottomTool ?? "console", onChange: onBottomToolChange });
  /** The default stripes are the frame's tool-window vocabulary; their fixture badge counts show only in demo mode. */
  const stripeItems = (side: "left" | "right") => {
    const s = side === "left" ? DEMO_STRIPE_LEFT : DEMO_STRIPE_RIGHT;
    const plain = (items: StripeItem[]) => items.map(({ badge: _badge, ...rest }) => rest);
    return demo ? {} : { top: plain(s.top), bottom: plain(s.bottom) };
  };
  const leftNode = left === undefined ? (demo ? <DockPanel /> : null) : left;
  const rightNode = right === undefined
    ? !demo ? null : <DockPanel title="Apollo"><p className="p-3.5 text-hz-md text-hz-fg-muted">Ask Apollo about the code in the editor. Pass a `right` panel to put your own chat here.</p></DockPanel>
    : right;
  const bottomNode = bottom === undefined
    ? !demo ? null : bottomTool === "issues"
      ? <DockPanel title="Issues"><ProblemsList className="h-full" /></DockPanel>
      : <DockPanel title="Console"><Terminal className="h-full" /></DockPanel>
    : bottom;
  const present = (n: ReactNode) => n != null && n !== false;
  const hasLeft = present(leftNode) && leftIsOpen;
  const hasRight = present(rightNode) && rightIsOpen;
  const hasBottom = present(bottomNode) && bottomIsOpen;
  /** Collapses a slot; focus inside it moves to its stripe button first (or the editor), or it would fall to the page body. */
  const hide = (slot: "left" | "right" | "bottom", close: () => void) => () => {
    const root = rootRef.current;
    const panel = root?.querySelector(`[data-panel=${slot}]`);
    if (root && panel?.contains(document.activeElement)) {
      const stripe = slot === "right" ? "right-stripe" : "left-stripe";
      const item = slot === "left" ? "files" : slot === "right" ? "apollo" : bottomTool;
      const target = root.querySelector<HTMLElement>(`[data-region=${stripe}] [data-item-id="${item}"]`)
        ?? entryPoint(root.querySelector("[data-region=editor]")!) ?? root.querySelector<HTMLElement>("[data-region=editor]");
      if (target && !target.hasAttribute("tabindex") && !target.matches(FOCUSABLE)) target.tabIndex = -1;
      target?.focus();
    }
    close();
  };
  const pressLeft = (id: string, next: boolean) => {
    if (id === "files") setLeftOpen(next);
    else if (id === "console" || id === "issues") {
      // Pressing the other bottom tool while the panel is open switches the tool and keeps the panel.
      if (next && id !== bottomTool) setBottomTool(id);
      setBottomOpen(next);
    }
    onToolWindowPress?.("left", id, next);
  };
  const cycleRegions = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "F6" || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) return;
    const stops = [...e.currentTarget.querySelectorAll("[data-region]")].map((region) => ({ region, to: entryPoint(region) })).filter((s) => s.to);
    if (stops.length === 0) return;
    e.preventDefault();
    const at = stops.findIndex((s) => s.region.contains(document.activeElement));
    const next = e.shiftKey ? (at < 0 ? stops.length - 1 : (at - 1 + stops.length) % stops.length) : (at + 1) % stops.length;
    stops[next].to!.focus();
  };
  const editor = (
    <div data-panel="editor" data-region="editor" role="region" aria-label="Editor" className={cn(PANEL, "bg-hz-surface")}>
      {children ?? (demo ? (
        <>
          <EditorTabs />
          <PathBar />
          <CodeEditor className="min-h-0 flex-1" />
        </>
      ) : null)}
    </div>
  );
  return (
    <div
      ref={setRefs(rootRef, ref)}
      data-appframe=""
      onKeyDown={cycleRegions}
      style={{ height, minHeight: 480 }}
      className={cn("flex min-w-0 flex-col overflow-hidden rounded-hz-window bg-hz-canvas shadow-hz-4", className)}
    >
      <div data-region="titlebar" className="contents">{titleBar ?? (demo ? <TitleBar /> : <TitleBar project={undefined} branch={undefined} runWidget={null} />)}</div>
      <div className="flex min-h-0 flex-1 gap-1.5 px-1.5">
        <div data-region="left-stripe" className="contents">
          {leftStripe ?? (<DockBar side="left" {...stripeItems("left")} pressed={[...(hasLeft ? ["files"] : []), ...(hasBottom ? [bottomTool] : [])]} onPress={pressLeft} />)}
        </div>
        <div className="min-h-0 min-w-0 flex-1">
          <SplitPane
            bare animated fixed="first" collapsed={!hasLeft} size={lw} onSizeChange={setLw} min={200} max={480} aria-label="Resize left panel"
            first={hasLeft && <div data-panel="left" data-region="left" className={cn(PANEL, "bg-hz-panel")}><FramePanelContext value={{ hide: hide("left", () => setLeftOpen(false)) }}>{leftNode}</FramePanelContext></div>}
            second={
              <SplitPane
                bare animated fixed="second" collapsed={!hasRight} size={rw} onSizeChange={setRw} min={280} max={640} aria-label="Resize right panel"
                first={
                  <SplitPane
                    bare animated orientation="vertical" fixed="second" collapsed={!hasBottom} size={bh} onSizeChange={setBh} min={120} max={480} aria-label="Resize bottom panel"
                    first={editor}
                    second={hasBottom && <div data-panel="bottom" data-region="bottom" className={cn(PANEL, "bg-hz-panel")}><FramePanelContext value={{ hide: hide("bottom", () => setBottomOpen(false)) }}>{bottomNode}</FramePanelContext></div>}
                  />
                }
                second={hasRight && <div data-panel="right" data-region="right" className={cn(PANEL, "bg-hz-panel")}><FramePanelContext value={{ hide: hide("right", () => setRightOpen(false)) }}>{rightNode}</FramePanelContext></div>}
              />
            }
          />
        </div>
        <div data-region="right-stripe" className="contents">
          {rightStripe ?? (<DockBar side="right" {...stripeItems("right")} pressed={hasRight ? ["apollo"] : []} onPress={(id, next) => { if (id === "apollo") setRightOpen(next); onToolWindowPress?.("right", id, next); }} />)}
        </div>
      </div>
      <div data-region="status" className="contents">{statusBar ?? (demo ? <StatusBar /> : <StatusBar left={undefined} right={undefined} />)}</div>
    </div>
  );
}
