/* The render page (dist/render/index.html): HorizonUI, the A2UI renderer and every story, in one classic script so it
 * loads from file:// without a server. render.ts calls window.hzRender, waits for it, then takes the screenshot. */
import { Component, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import type { ProcessableMessagePayload } from "@a2ui/web_core";
import { HorizonProvider } from "@horizonloop/ui";
import { HorizonA2UISurface, createHorizonProcessor } from "@horizonloop/a2ui";
import { STORIES } from "hz:stories";
import type { RenderRequest, RenderResult } from "./protocol";

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** The error a story or surface threw while rendering, for hzRender to report instead of a blank screenshot. */
let renderError: string | undefined;

class Catch extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    renderError = message(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const root = createRoot(document.getElementById("root")!);

/** What a request draws, or why it can't. */
type Content = { node: ReactNode } | { error: string };

function content(request: RenderRequest): Content {
  if (request.kind === "story") {
    const Story = STORIES[request.component]?.[request.story];
    return Story ? { node: <Story /> } : { error: `No story ${request.story} for ${request.component}.` };
  }
  const processor = createHorizonProcessor();
  for (const [i, m] of request.messages.entries()) {
    try {
      // The input is unvalidated JSON; the processor validates each message and throws what it rejects.
      processor.processMessages([m] as ProcessableMessagePayload);
    } catch (e) {
      return { error: `A2UI message ${i + 1} was rejected: ${message(e)}` };
    }
  }
  const surfaces = [...processor.model.surfacesMap.values()];
  if (!surfaces.length) return { error: "The A2UI messages create no surface (send createSurface first)." };
  return {
    node: (
      <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: 16 }}>
        {surfaces.map((s) => <HorizonA2UISurface key={s.id} surface={s} theme={request.theme} />)}
      </div>
    ),
  };
}

window.hzRender = async (request: RenderRequest): Promise<RenderResult> => {
  renderError = undefined;
  // The page canvas follows the theme too, so space around the content matches it.
  document.documentElement.dataset.hzTheme = request.theme;
  document.documentElement.style.colorScheme = request.theme;
  let made: Content;
  try {
    made = content(request);
  } catch (e) {
    return { ok: false, error: message(e) };
  }
  if ("error" in made) return { ok: false, error: made.error };
  const { node } = made;
  flushSync(() => root.render(<HorizonProvider theme={request.theme}><Catch>{node}</Catch></HorizonProvider>));
  await document.fonts.ready;
  // Two frames: effects have run and layout has settled before the screenshot.
  await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
  return renderError ? { ok: false, error: renderError } : { ok: true };
};
