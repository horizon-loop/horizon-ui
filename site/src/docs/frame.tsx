import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { HorizonProvider } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import "../../../dist/horizon-ui.css";
import { loadStory } from "./previews";

/* One story in its own document (docs/frame.html?c=Dialog&s=RenameFile&t=dark). The docs page shows every example in a
 * frame like this, so a story's open dialog, scroll lock, portal or focus stays inside the frame instead of taking over the
 * page. The frame reports its height to the page and follows the page's theme. */
const params = new URLSearchParams(window.location.search);

/* Stories open menus, dialogs and popovers on mount, and those focus themselves. From inside a frame that would pull the
 * page's focus into the example and scroll the docs page to it on load; so script focus waits until the reader has
 * focused this frame (a click or Tab into it), after which everything focuses as usual. select() is gated too: it
 * focuses the field (Radix selects a dialog's first input after focusing it). */
for (const proto of [HTMLElement.prototype, HTMLInputElement.prototype, HTMLTextAreaElement.prototype] as const) {
  const name = proto === HTMLElement.prototype ? "focus" : "select";
  const original = (proto as unknown as Record<string, (...args: unknown[]) => void>)[name];
  Object.defineProperty(proto, name, {
    configurable: true,
    writable: true,
    value(this: HTMLElement, ...args: unknown[]) { if (document.hasFocus()) original.apply(this, args); },
  });
}
const component = params.get("c") ?? "";
const story = params.get("s") ?? "";

function Frame() {
  const [theme, setTheme] = useState<Theme>(params.get("t") === "light" ? "light" : "dark");
  const [Story, setStory] = useState<{ C: ComponentType } | { error: string } | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadStory(component, story).then((C) => setStory({ C }), (e: Error) => setStory({ error: e.message }));
    const onMessage = (e: MessageEvent) => {
      if (e.source === window.parent && (e.data?.hzTheme === "light" || e.data?.hzTheme === "dark")) setTheme(e.data.hzTheme);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.style.colorScheme = theme;
    const el = root.current!;
    const report = () => window.parent.postMessage({ hzFrameHeight: Math.ceil(el.getBoundingClientRect().height) }, window.location.origin);
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [theme]);

  return (
    <HorizonProvider ref={root} theme={theme}>
      {Story && "C" in Story ? <Story.C /> : Story ? <p style={{ padding: 16 }}>{Story.error}</p> : null}
    </HorizonProvider>
  );
}

createRoot(document.getElementById("root")!).render(<Frame />);
