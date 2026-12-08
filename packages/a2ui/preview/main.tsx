/* One A2UI fixture per page: ?fixture=<name>&theme=light|dark. #root gets data-ready once the surface has rendered. */
import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../../dist/horizon-ui.css";
import { HorizonA2UISurface, createHorizonProcessor } from "../src/index";

// a2ui/parity/fixtures: fixtures only the cross-runtime comparison draws (scripts/a2ui-parity.py keeps them in step).
const FIXTURES = import.meta.glob<{ default: { createSurface?: { surfaceId: string } }[] }>(
  ["../../../a2ui/fixtures/*.json", "../../../a2ui/parity/fixtures/*.json"],
  { eager: true },
);
const byName = Object.fromEntries(Object.entries(FIXTURES).map(([path, mod]) => [path.slice(path.lastIndexOf("/") + 1, -5), mod.default]));

function Fixture({ name, theme }: { name: string; theme: "light" | "dark" }) {
  const messages = byName[name];
  const [actions, setActions] = useState<string[]>([]);
  const processor = useMemo(() => {
    const p = createHorizonProcessor((a) => setActions((list) => [...list, a.name]));
    p.processMessages(messages as Parameters<typeof p.processMessages>[0]);
    return p;
  }, [messages]);
  const surface = processor.model.surfacesMap.get(messages[0].createSurface!.surfaceId)!;
  useEffect(() => {
    const t = setTimeout(() => document.getElementById("root")!.setAttribute("data-ready", "true"), 50);
    return () => clearTimeout(t);
  }, []);
  return (
    <div data-hz-theme={theme} style={{ minHeight: "100vh", background: "var(--color-hz-canvas)" }}>
      <div style={{ maxWidth: 760, padding: 24, boxSizing: "border-box" }}>
        <HorizonA2UISurface surface={surface} theme={theme} />
        <output id="actions" hidden>{JSON.stringify(actions)}</output>
      </div>
    </div>
  );
}

const params = new URLSearchParams(location.search);
const name = params.get("fixture");
const theme = params.get("theme") === "dark" ? "dark" : "light";
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {name && byName[name] ? <Fixture name={name} theme={theme} /> : <pre id="fixture-ids">{JSON.stringify(Object.keys(byName))}</pre>}
  </StrictMode>,
);
