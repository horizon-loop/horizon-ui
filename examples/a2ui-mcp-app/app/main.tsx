/* The MCP App: draws the A2UI messages in each tool result with @horizonloop/a2ui, in the host's light or dark theme,
 * and sends the user's actions to the server's `horizonui_action` tool, applying the messages it answers with. */
import { StrictMode, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@modelcontextprotocol/ext-apps";
import type { ActionPayload } from "@a2ui/web_core";
import { InlineAlert, type Theme } from "@horizonloop/ui";
import { HorizonA2UISurface, createHorizonProcessor, useA2uiSurfaces } from "@horizonloop/a2ui";
import "../../../dist/horizon-ui.css";

const A2UI_MIME_TYPE = "application/a2ui+json";

/** The tool result shape the app reads: content blocks, some of them A2UI embedded resources. */
interface ToolResult {
  isError?: boolean;
  content?: { type: string; text?: string; resource?: { mimeType?: string; text?: string } }[];
}

/* The app's own state, outside React: the host can deliver a result before the first render. */
let view: { theme: Theme; error?: string } = { theme: "light" };
const listeners = new Set<() => void>();
function update(next: Partial<typeof view>) {
  view = { ...view, ...next };
  // The document's color scheme follows the host's theme. A dark host page around a light-scheme frame makes the
  // browser paint the frame's canvas opaque white, which shows around the surfaces.
  document.documentElement.style.colorScheme = view.theme;
  for (const listener of listeners) listener();
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const app = new App({ name: "horizonui-a2ui", version: "0.1.0" }, { availableDisplayModes: ["inline"] }, { autoResize: true });
const processor = createHorizonProcessor((action) => void send(action));

/** Applies the A2UI messages in a tool result; a failed result or a message the renderer rejects shows as an alert. */
function apply(result: ToolResult) {
  if (result.isError) {
    update({ error: result.content?.find((c) => c.type === "text")?.text ?? "The tool failed." });
    return;
  }
  try {
    for (const block of result.content ?? []) {
      if (block.type === "resource" && block.resource?.mimeType === A2UI_MIME_TYPE && block.resource.text) {
        processor.processMessages(JSON.parse(block.resource.text));
      }
    }
    update({ error: undefined });
  } catch (e) {
    update({ error: e instanceof Error ? e.message : String(e) });
  }
}

/** A user action goes to the server, which answers with the messages that update the surface. */
async function send(action: ActionPayload) {
  try {
    apply(await app.callServerTool({ name: "horizonui_action", arguments: { action } }) as ToolResult);
  } catch (e) {
    update({ error: e instanceof Error ? e.message : String(e) });
  }
}

function Surfaces() {
  const { theme, error } = useSyncExternalStore(subscribe, () => view);
  const surfaces = useA2uiSurfaces(processor);
  return (
    <div id="surfaces" data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: 12, padding: 4 }}>
      {error && <InlineAlert tone="danger" title="The surface could not be drawn">{error}</InlineAlert>}
      {surfaces.map((surface) => <HorizonA2UISurface key={surface.id} surface={surface} theme={theme} />)}
    </div>
  );
}

app.ontoolresult = (result) => apply(result as ToolResult);
app.onhostcontextchanged = (context) => { if (context.theme) update({ theme: context.theme }); };
createRoot(document.getElementById("root")!).render(<StrictMode><Surfaces /></StrictMode>);
await app.connect();
update({ theme: app.getHostContext()?.theme ?? "light" });
