import { Component, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Button, HorizonProvider, Icons, InlineAlert, SegmentedControl, Select, TextArea } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
// @horizonloop/a2ui from this checkout's source, as the playground and the tests use it.
import { HorizonA2UISurface, createHorizonProcessor } from "../../../packages/a2ui/src/index";
import type { HorizonA2UISurfaceProps } from "../../../packages/a2ui/src/index";
import { STRICT_VALIDATION } from "@a2ui/web_core";
import type { ProcessableMessagePayload } from "@a2ui/web_core";

/** The shared fixtures (a2ui/fixtures), as written: every HorizonUI renderer is checked against them. */
const FILES = import.meta.glob<string>("../../../a2ui/fixtures/*.json", { query: "?raw", import: "default", eager: true });
const ORDER = ["approval-card", "run-summary", "settings-form", "diff-review"];
export const FIXTURES = Object.entries(FILES)
  .map(([path, text]) => ({ id: path.slice(path.lastIndexOf("/") + 1, -5), text }))
  .sort((a, b) => (ORDER.indexOf(a.id) + 1 || 99) - (ORDER.indexOf(b.id) + 1 || 99) || a.id.localeCompare(b.id));

/** A2UI messages from the editor: a JSON array, one message, or JSON Lines. */
function parseMessages(text: string): unknown[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  try {
    const value: unknown = JSON.parse(trimmed);
    return Array.isArray(value) ? value : [value];
  } catch (error) {
    const lines = trimmed.split("\n").filter((l) => l.trim());
    if (lines.length < 2) throw error;
    return lines.map((line, i) => {
      try {
        return JSON.parse(line) as unknown;
      } catch {
        throw new Error(`Line ${i + 1} is not JSON.`);
      }
    });
  }
}

/** What the preview shows: the surfaces of the last messages the renderer accepted. */
interface Rendered {
  /** Counts renders, so a surface that failed to draw gets a fresh boundary next time. */
  serial: number;
  messages: number;
  surfaces: HorizonA2UISurfaceProps["surface"][];
}

/** A surface that throws while drawing shows as an alert instead of taking the page down; a new render resets it. */
export class SurfaceBoundary extends Component<{ children: ReactNode }, { error?: string }> {
  state: { error?: string } = {};
  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
  render() {
    return this.state.error ? <InlineAlert tone="danger" title="The surface failed to draw">{this.state.error}</InlineAlert> : this.props.children;
  }
}

/** Messages handed to the playground from outside it (a sample card): `serial` changes on every load, even of the same sample. */
export interface PlaygroundLoad { serial: number; label: string; text: string }

/** Paste A2UI 1.0 messages (or pick a fixture, or load a sample from the page) and see them drawn by @horizonloop/a2ui, light or dark. */
export function Playground({ siteTheme, load }: { siteTheme: Theme; load?: PlaygroundLoad }) {
  const [fixture, setFixture] = useState(() => {
    const asked = new URLSearchParams(location.search).get("fixture");
    return FIXTURES.some((f) => f.id === asked) ? asked! : FIXTURES[0].id;
  });
  const fixtureText = FIXTURES.find((f) => f.id === fixture)!.text;
  const [text, setText] = useState(fixtureText);
  const [source, setSource] = useState(text);
  const [theme, setTheme] = useState<Theme>(siteTheme);
  const [actions, setActions] = useState<string[]>([]);
  const [rendered, setRendered] = useState<Rendered>();
  const [error, setError] = useState<string>();
  useEffect(() => setTheme(siteTheme), [siteTheme]);
  // The sample last loaded from the page, until a fixture is picked: the picker names it and Reset returns to it.
  const [sample, setSample] = useState<PlaygroundLoad>();
  useEffect(() => {
    if (!load) return;
    setSample(load);
    setText(load.text);
    setSource(load.text);
    setActions([]);
  }, [load]);

  // Edits render after a short pause, so a half-typed message doesn't flash an error.
  useEffect(() => {
    const t = setTimeout(() => setSource(text), 250);
    return () => clearTimeout(t);
  }, [text]);

  // A fresh processor per source; a rejected source keeps the last surfaces on screen under the error.
  useEffect(() => {
    try {
      const messages = parseMessages(source);
      const processor = createHorizonProcessor((action) => {
        const detail = { context: action.context, ...(action.metadata ? { metadata: action.metadata } : {}) };
        setActions((list) => [`${action.name} ${JSON.stringify(detail)}`, ...list].slice(0, 6));
      }, { validationConfig: STRICT_VALIDATION }); // reject what an app's renderer would: unknown components, broken trees
      processor.processMessages(messages as ProcessableMessagePayload);
      setRendered((last) => ({ serial: (last?.serial ?? 0) + 1, messages: messages.length, surfaces: [...processor.model.surfacesMap.values()] }));
      setError(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [source]);

  const pick = (id: string) => {
    const next = FIXTURES.find((f) => f.id === id);
    if (!next) return;
    setSample(undefined);
    setFixture(id);
    setText(next.text);
    setSource(next.text);
    setActions([]);
  };
  const base = sample?.text ?? fixtureText;
  const edited = text !== base;
  const reset = () => {
    if (!sample) return pick(fixture);
    setText(sample.text);
    setSource(sample.text);
    setActions([]);
  };
  const surfaces = rendered?.surfaces ?? [];

  return (
    <div className="a2-play">
      <div className="a2-pane">
        <div className="codehead hz-hairline-b">
          <Select
            aria-label="Example messages" size="sm" className="a2-pick" value={edited || sample ? undefined : fixture}
            placeholder={sample && !edited ? sample.label : "Your messages"}
            onValueChange={pick} options={FIXTURES.map((f) => ({ value: f.id, label: f.id.charAt(0).toUpperCase() + f.id.slice(1).replace(/-/g, " ") }))}
          />
          <span className="a2-headend">
            {edited && <Button size="sm" variant="ghost" onClick={reset} leading={<Icons.Undo />}>Reset</Button>}
            <span className="mono">A2UI 1.0 · JSON</span>
          </span>
        </div>
        <div className="a2-editor">
          <TextArea bare mono autoGrow={false} spellCheck={false} className="a2-text" aria-label="A2UI messages" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
      </div>
      <div className="a2-pane">
        <div className="codehead hz-hairline-b">
          <SegmentedControl size="sm" aria-label="Preview theme" value={theme} onValueChange={(v) => setTheme(v as Theme)}
            options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
          <span className="mono" role="status">
            {rendered ? `${rendered.messages} messages · ${surfaces.length} ${surfaces.length === 1 ? "surface" : "surfaces"}` : ""}
          </span>
        </div>
        <HorizonProvider theme={theme} className="a2-stage">
          {error && <InlineAlert tone="danger" title="Not rendered: the preview shows the last messages that were">{error}</InlineAlert>}
          <SurfaceBoundary key={rendered?.serial}>
            {surfaces.map((surface) => <HorizonA2UISurface key={surface.id} surface={surface} theme={theme} />)}
          </SurfaceBoundary>
          {!surfaces.length && !error && <p className="a2-empty">No surface yet: send a createSurface message.</p>}
        </HorizonProvider>
        <div className="a2-log hz-hairline-t">
          <span className="eyebrow">Actions sent to the agent</span>
          {actions.length ? <pre>{actions.join("\n")}</pre> : <p>Press a button or change an input in the surface.</p>}
        </div>
      </div>
    </div>
  );
}
