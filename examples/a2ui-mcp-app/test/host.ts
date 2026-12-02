/* A minimal MCP Apps host for the harness, bundled for Chromium: it loads the app's HTML into a sandboxed srcdoc iframe
 * (scripts only, an opaque origin, as hosts do), speaks the host side of the protocol with the SDK's AppBridge, sends
 * the tool result once the app has initialized, and forwards the app's tool calls to the MCP client in Node
 * (`window.callServerTool`, exposed by the test). */
import { AppBridge, PostMessageTransport } from "@modelcontextprotocol/ext-apps/app-bridge";
import type { CallToolResult } from "@modelcontextprotocol/client";

declare global {
  interface Window {
    callServerTool(params: { name: string; arguments?: Record<string, unknown> }): Promise<CallToolResult>;
    openApp(html: string, result: CallToolResult, theme: "light" | "dark"): Promise<void>;
    appCalls: string[];
  }
}

window.appCalls = [];
window.openApp = async (html, result, theme) => {
  document.documentElement.style.colorScheme = theme;
  document.body.style.background = theme === "dark" ? "#141416" : "#f4f4f5";
  const iframe = document.createElement("iframe");
  iframe.setAttribute("sandbox", "allow-scripts");
  iframe.style.cssText = "display:block;width:720px;height:200px;border:0";
  document.body.replaceChildren(iframe);

  const bridge = new AppBridge(null, { name: "horizonui-harness", version: "0.0.0" }, { serverTools: {} }, {
    hostContext: { theme, displayMode: "inline" },
  });
  bridge.oncalltool = async (params) => {
    window.appCalls.push(params.name);
    return window.callServerTool(params);
  };
  bridge.onsizechange = ({ height }) => {
    if (height) iframe.style.height = `${Math.ceil(height)}px`;
  };
  const initialized = Promise.withResolvers<void>();
  bridge.oninitialized = () => initialized.resolve();

  // Listen before the app loads: it sends ui/initialize as soon as its script runs. The iframe's WindowProxy stays the
  // same when the srcdoc navigates it.
  await bridge.connect(new PostMessageTransport(iframe.contentWindow!, iframe.contentWindow!));
  iframe.srcdoc = html;
  await initialized.promise;
  await bridge.sendToolResult(result);
};
