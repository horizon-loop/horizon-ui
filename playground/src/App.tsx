import { useEffect, useState } from "react";
import { HorizonProvider } from "@horizonloop/ui";
import type { Theme } from "@horizonloop/ui";
import { SectionPage } from "./Section";
import { sections } from "./sections/registry";

const params = new URLSearchParams(location.search);
const themeParam: Theme = params.get("theme") === "dark" ? "dark" : "light";
/** `?w=1440` pins the page width in single-section mode (composed screens are designed at 1440). */
const widthParam = Number(params.get("w")) || undefined;

function Single({ id }: { id: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { document.fonts.ready.then(() => setReady(true)); }, []);
  const def = sections.find((s) => s.id === id);
  return (
    <HorizonProvider theme={themeParam} className="min-h-screen">
      <div data-ready={!def ? "error" : ready ? "true" : undefined} style={widthParam ? { width: widthParam } : undefined}>
        {def ? <SectionPage def={def} /> : <p className="p-8 text-hz-danger">Unknown section: {id}</p>}
      </div>
    </HorizonProvider>
  );
}

function Gallery() {
  const [theme, setTheme] = useState<Theme>("light");
  const [active, setActive] = useState(sections[0]?.id);
  const def = sections.find((s) => s.id === active) ?? sections[0];
  const groups = [...new Set(sections.map((s) => s.group))];
  const toggle = (t: Theme) => (
    <button
      key={t}
      onClick={() => setTheme(t)}
      className={`rounded-hz-control px-3 h-hz-control-sm text-hz-sm capitalize ${theme === t ? "bg-hz-selected text-hz-fg font-medium" : "text-hz-fg-muted hover:bg-hz-hover"}`}
    >
      {t}
    </button>
  );
  return (
    <HorizonProvider theme={theme} className="min-h-screen">
      <div className="flex min-h-screen">
        <nav className="bg-hz-panel hz-hairline-r w-56 shrink-0 p-4 flex flex-col gap-4">
          <div className="text-hz-md font-semibold text-hz-fg">HorizonUI</div>
          <div className="flex gap-1">{(["light", "dark"] as Theme[]).map(toggle)}</div>
          {groups.map((g) => (
            <div key={g} className="flex flex-col gap-0.5">
              <div className="hz-caps text-hz-xs text-hz-fg-subtle mb-1">{g}</div>
              {sections.filter((s) => s.group === g).map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActive(s.id)}
                  className={`text-left rounded-hz-control px-2 h-hz-control-sm text-hz-sm ${active === s.id ? "bg-hz-selected text-hz-fg font-medium" : "text-hz-fg-muted hover:bg-hz-hover"}`}
                >
                  {s.title}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <main className="flex-1 min-w-0">{def && <SectionPage def={def} />}</main>
      </div>
    </HorizonProvider>
  );
}

export function App() {
  if (params.get("list")) {
    const viewports = Object.fromEntries(sections.flatMap((s) => (s.viewport ? [[s.id, s.viewport]] : [])));
    const settle = Object.fromEntries(sections.flatMap((s) => (s.settleMs ? [[s.id, s.settleMs]] : [])));
    return <><pre id="section-ids">{JSON.stringify(sections.map((s) => s.id))}</pre><pre id="section-viewports">{JSON.stringify(viewports)}</pre><pre id="section-settle">{JSON.stringify(settle)}</pre></>;
  }
  const id = params.get("section");
  return id ? <Single id={id} /> : <Gallery />;
}
