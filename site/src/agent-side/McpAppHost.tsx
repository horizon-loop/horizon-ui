import { useEffect, useRef, useState } from "react";
import { SegmentedControl } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { AppBridge, PostMessageTransport } from "mcp-app-bridge";
import { answerAction, surfaceResult } from "../../../examples/a2ui-mcp-app/src/tools";
import type { SurfaceAction } from "../../../examples/a2ui-mcp-app/src/tools";
import type { AgentToRendererMessage } from "@a2ui/agent";
import { useOnScreen } from "../a2ui/live/hooks";
import { REPLAYS, REPLAY_LABELS } from "./AgentReplay";

/* The example MCP App (examples/a2ui-mcp-app), hosted by this page. Its built HTML (served at mcp-app.html) loads into a
 * sandboxed srcdoc iframe, as MCP hosts load apps; the page speaks the host side of MCP Apps with the SDK's AppBridge.
 * The model's tool call is horizonui_example with a shared fixture; the app's horizonui_action calls run the server's
 * own answer (examples/a2ui-mcp-app/src/tools.ts) here instead of over stdio. Every protocol message is logged. */

const FIXTURES = import.meta.glob<AgentToRendererMessage[]>("../../../a2ui/fixtures/*.json", { eager: true, import: "default" });
const fixture = (name: string) => FIXTURES[`../../../a2ui/fixtures/${name}.json`];

interface LogLine { dir: "in" | "out"; text: string }

/** The method of a JSON-RPC message the app posts, for the log: requests and notifications by name, replies by id. */
function methodOf(data: unknown): string | undefined {
  if (typeof data !== "object" || data === null || !("jsonrpc" in data)) return undefined;
  if ("method" in data && typeof data.method === "string") {
    const params = "params" in data ? data.params as Record<string, unknown> | undefined : undefined;
    return data.method === "tools/call" && params ? `tools/call ${String(params.name)}` : data.method;
  }
  return undefined;
}

export function McpAppHost({ theme }: { theme: Theme }) {
  const [name, setName] = useState(REPLAYS[0].id);
  const [log, setLog] = useState<LogLine[]>([]);
  const [height, setHeight] = useState(240);
  const [failed, setFailed] = useState<string>();
  const frame = useRef<HTMLIFrameElement>(null);
  const bridgeRef = useRef<AppBridge>(null);
  const host = useRef<HTMLDivElement>(null);
  const seen = useOnScreen(host, { margin: "400px", once: true });
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const prompt = REPLAYS.find((r) => r.id === name)?.prompt ?? "";

  useEffect(() => {
    const iframe = frame.current;
    if (!seen || !iframe) return;
    let closed = false;
    const add = (line: LogLine) => { if (!closed) setLog((l) => [...l, line]); };
    setLog([]);
    setFailed(undefined);

    // The app's side of the conversation, read off the window for the log (the bridge answers it).
    const listen = (e: MessageEvent) => {
      if (e.source !== iframe.contentWindow) return;
      const method = methodOf(e.data);
      if (method) add({ dir: "in", text: method });
    };
    addEventListener("message", listen);

    const bridge = new AppBridge(null, { name: "horizonui.dev", version: "1.0.0" }, { serverTools: {} }, {
      hostContext: { theme: themeRef.current, displayMode: "inline" },
    });
    bridgeRef.current = bridge;
    bridge.oncalltool = async (params) => {
      if (params.name !== "horizonui_action") throw new Error(`No tool ${params.name} on this page.`);
      const action = (params.arguments as { action: SurfaceAction }).action;
      const result = answerAction(action);
      add({ dir: "out", text: `result: ${result.content[0]?.type === "text" ? result.content[0].text : "ok"}` });
      return result;
    };
    bridge.onsizechange = ({ height: h }) => { if (h) setHeight(Math.ceil(h)); };

    void (async () => {
      try {
        const initialized = new Promise<void>((resolve) => { bridge.oninitialized = () => resolve(); });
        // Listen before the app loads: it sends ui/initialize as soon as its script runs.
        await bridge.connect(new PostMessageTransport(iframe.contentWindow!, iframe.contentWindow!));
        const html = await (await fetch("mcp-app.html")).text();
        if (closed) return;
        iframe.srcdoc = html;
        await initialized;
        add({ dir: "out", text: `tool result: horizonui_example ${name}` });
        await bridge.sendToolResult(surfaceResult(`Shown the ${name} example.`, fixture(name), `a2ui://horizonui/examples/${name}`));
      } catch (e) {
        if (!closed) setFailed(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      closed = true;
      removeEventListener("message", listen);
      bridgeRef.current = null;
      void bridge.close();
    };
  }, [seen, name]);

  // The host's theme follows the site's switch, as a host's follows its own.
  useEffect(() => {
    const bridge = bridgeRef.current;
    if (!bridge) return;
    bridge.setHostContext({ theme, displayMode: "inline" });
    setLog((l) => [...l, { dir: "out", text: `host context: ${theme}` }]);
  }, [theme]);

  return (
    <div ref={host} className="as-demo">
      <div className="as-bar">
        <SegmentedControl
          aria-label="Example"
          size="sm"
          value={name}
          onValueChange={(v) => setName(v)}
          options={REPLAYS.map((r) => ({ value: r.id, label: REPLAY_LABELS[r.id] }))}
        />
      </div>
      <div className="as-host">
        <div className="as-chat">
          <p className="as-prompt"><span className="mono">user</span>{prompt}</p>
          <p className="as-toolcall mono">tool · horizonui_example({`{ name: "${name}" }`})</p>
          <div className="as-appframe">
            <p className="as-label">ui://horizonui/surface.html <span className="mono">sandboxed iframe</span></p>
            {failed ? <p className="as-failed">The app did not load: {failed}</p> : null}
            <iframe key={name} ref={frame} title={`MCP App: ${REPLAY_LABELS[name]}`} sandbox="allow-scripts" style={{ height }} />
          </div>
        </div>
        <div className="as-pane as-log">
          <p className="as-label">MCP Apps protocol</p>
          <ol>
            {log.map((l, i) => (
              <li key={i} className={l.dir === "in" ? "in" : "out"}><span aria-hidden="true">{l.dir === "in" ? "←" : "→"}</span><span className="mono">{l.text}</span></li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
