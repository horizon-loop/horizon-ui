import type React from "react";
import type { SectionDef } from "./sections/registry";

/** Grid cell for one specimen; `wide` spans the full row. */
export function Specimen({ label, children, wide }: { label: string; children?: React.ReactNode; wide?: boolean }) {
  return (
    <div className="bg-hz-surface shadow-hz-1 rounded-hz-card p-5 min-w-0" style={wide ? { gridColumn: "1 / -1" } : undefined}>
      <div className="text-hz-xs text-hz-fg-subtle uppercase tracking-wide mb-4">{label}</div>
      {children}
    </div>
  );
}

/** A section's title followed by its specimens in a responsive grid. */
export function SectionPage({ def }: { def: SectionDef }) {
  if (def.bare) {
    // A composed screen fills its viewport; the height is explicit so the screen's own scrolling regions stay deterministic.
    return <div className="bg-hz-canvas p-3" style={{ height: def.viewport?.height ?? 900 }}>{def.render()}</div>;
  }
  return (
    <div className="bg-hz-canvas p-8">
      <h1 className="text-hz-xl font-semibold text-hz-fg mb-6">{def.title}</h1>
      <div style={{ display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))" }}>
        {def.render()}
      </div>
    </div>
  );
}
