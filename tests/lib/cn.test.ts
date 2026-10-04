import { cn } from "../../src/lib/cn";

test("merges and dedupes conflicting tailwind classes, last wins", () => {
  expect(cn("px-2 text-hz-sm", false && "hidden", "px-4")).toBe("text-hz-sm px-4");
});

test("keeps distinct hz token utilities", () => {
  expect(cn("bg-hz-surface", "text-hz-fg")).toBe("bg-hz-surface text-hz-fg");
});

test("bg-image hz utilities do not collide with bg colours", () => {
  expect(cn("bg-hz-key", "bg-hz-surface")).toBe("bg-hz-key bg-hz-surface");
  expect(cn("bg-hz-surface", "bg-hz-key")).toBe("bg-hz-surface bg-hz-key");
  for (const g of ["key-hover", "tray", "groove", "groove-h", "ai", "ink-fill", "accent-fill", "thumb"]) {
    expect(cn(`bg-hz-${g}`, "bg-hz-surface"), g).toBe(`bg-hz-${g} bg-hz-surface`);
  }
  expect(cn("bg-hz-key", "bg-hz-tray")).toBe("bg-hz-tray");
  expect(cn("bg-hz-key", "bg-hz-key-hover")).toBe("bg-hz-key-hover");
});

test("border-hz-ai survives border colours and shadow names merge as shadows", () => {
  expect(cn("border-hz-ai", "border-hz-line")).toBe("border-hz-ai border-hz-line");
  expect(cn("shadow-hz-1", "shadow-hz-focus")).toBe("shadow-hz-focus");
  expect(cn("shadow-hz-fill", "shadow-hz-thumb")).toBe("shadow-hz-thumb");
  expect(cn("shadow-hz-1", "ring-1")).toBe("shadow-hz-1 ring-1");
});
