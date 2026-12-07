import { act, waitFor, render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { Tree, TrackList } from "../../src";
import { useGlide } from "../../src/lib/useGlide";

const nodes = [
  { id: "src", label: "src", kind: "folder" as const, children: [
    { id: "a", label: "App.tsx", kind: "tsx" as const },
    { id: "b", label: "main.ts", kind: "ts" as const, status: "modified" as const },
  ]},
  { id: "readme", label: "README.md", kind: "md" as const },
];

test("tree semantics and keyboard expand/collapse", async () => {
  const onExpandedChange = vi.fn();
  render(<Tree nodes={nodes} defaultExpanded={[]} onExpandedChange={onExpandedChange} aria-label="Project" />);
  const src = screen.getByRole("treeitem", { name: /src/ });
  expect(src.getAttribute("aria-expanded")).toBe("false");
  src.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(onExpandedChange).toHaveBeenLastCalledWith(["src"], expect.objectContaining({ source: "user" }));
  expect(screen.getByRole("treeitem", { name: /App.tsx/ })).toBeTruthy();
  await userEvent.keyboard("{ArrowLeft}");
  expect(onExpandedChange).toHaveBeenLastCalledWith([], expect.objectContaining({ source: "user" }));
});

test("selection and activation", async () => {
  const onSelectedChange = vi.fn();
  const onActivate = vi.fn();
  render(<Tree nodes={nodes} defaultExpanded={["src"]} onSelectedChange={onSelectedChange} onActivate={onActivate} aria-label="P" />);
  await userEvent.click(screen.getByRole("treeitem", { name: /main.ts/ }));
  expect(onSelectedChange).toHaveBeenCalledWith("b");
  await userEvent.keyboard("{Enter}");
  expect(onActivate).toHaveBeenCalledWith(expect.objectContaining({ id: "b" }));
});

test("modified status colour", () => {
  const { container } = render(<Tree nodes={nodes} defaultExpanded={["src"]} />);
  expect(container.innerHTML).toContain("text-hz-vcs-modified");
});

test("TrackList selects with keyboard", async () => {
  const onValueChange = vi.fn();
  render(<TrackList items={[{ id: "1", label: "One" }, { id: "2", label: "Two" }]} onValueChange={onValueChange} aria-label="L" />);
  screen.getByRole("option", { name: "One" }).focus();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect(onValueChange).toHaveBeenLastCalledWith("2");
});

test("default tree is the kotlin-service project", () => {
  render(<Tree />);
  expect(screen.getByRole("treeitem", { name: /kotlin-service/ })).toBeTruthy();
  expect(screen.getByRole("treeitem", { name: /build\.config/ })).toBeTruthy();
});

test("aria-level, aria-selected and one tab stop", () => {
  render(<Tree nodes={nodes} defaultExpanded={["src"]} defaultSelected="a" aria-label="P" />);
  expect(screen.getByRole("treeitem", { name: /App.tsx/ }).getAttribute("aria-level")).toBe("2");
  expect(screen.getByRole("treeitem", { name: /App.tsx/ }).getAttribute("aria-selected")).toBe("true");
  expect(screen.getByRole("treeitem", { name: /src/ }).getAttribute("aria-level")).toBe("1");
  const stops = screen.getAllByRole("treeitem").filter((n) => n.tabIndex === 0);
  expect(stops).toHaveLength(1);
  expect(stops[0].textContent).toContain("App.tsx");
});

test("arrows, Home/End, parent navigation and typeahead", async () => {
  render(<Tree nodes={nodes} defaultExpanded={["src"]} aria-label="P" />);
  screen.getByRole("treeitem", { name: /src/ }).focus();
  await userEvent.keyboard("{ArrowRight}"); // enters first child
  expect(document.activeElement?.textContent).toContain("App.tsx");
  await userEvent.keyboard("{ArrowLeft}"); // back to parent
  expect(document.activeElement?.textContent).toContain("src");
  await userEvent.keyboard("{End}");
  expect(document.activeElement?.textContent).toContain("README.md");
  await userEvent.keyboard("{Home}");
  expect(document.activeElement?.textContent).toBe("src");
  await userEvent.keyboard("m");
  expect(document.activeElement?.textContent).toContain("main.ts");
});

test("disabled nodes are skipped by keyboard", async () => {
  const withDisabled = [
    { id: "a", label: "alpha" }, { id: "b", label: "beta", disabled: true }, { id: "c", label: "gamma" },
  ];
  render(<Tree nodes={withDisabled} aria-label="P" />);
  screen.getByRole("treeitem", { name: /alpha/ }).focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement?.textContent).toContain("gamma");
  expect(screen.getByRole("treeitem", { name: /beta/ }).getAttribute("aria-disabled")).toBe("true");
});

test("selection colour follows focused", () => {
  const { rerender } = render(<Tree nodes={nodes} defaultSelected="readme" />);
  expect(screen.getByRole("treeitem", { name: /README/ }).className).toContain("bg-hz-selected");
  expect(screen.getByRole("treeitem", { name: /README/ }).className).not.toContain("bg-hz-selected-inactive");
  rerender(<Tree nodes={nodes} defaultSelected="readme" focused={false} />);
  expect(screen.getByRole("treeitem", { name: /README/ }).className).toContain("bg-hz-selected-inactive");
});

test("status colours, indent guides and padding", () => {
  const all = ["added", "deleted", "conflict", "ignored"].map((s) => ({ id: s, label: s, status: s as "added" }));
  const { container } = render(<Tree nodes={[{ id: "d", label: "dir", kind: "folder", children: all }]} defaultExpanded={["d"]} />);
  const html = container.innerHTML;
  for (const c of ["text-hz-vcs-added", "text-hz-vcs-deleted line-through", "text-hz-vcs-conflict", "text-hz-fg-subtle"]) expect(html).toContain(c);
  expect(container.querySelectorAll("[data-tree-guide]").length).toBe(1);
  expect((screen.getByRole("treeitem", { name: /added/ }) as HTMLElement).style.paddingLeft).toBe("28px");
  expect((screen.getByRole("treeitem", { name: /dir/ }) as HTMLElement).style.paddingLeft).toBe("12px");
});

test("indentGuides=false renders none; ref and className land on the root", () => {
  const ref = { current: null as HTMLDivElement | null };
  const { container } = render(<Tree ref={ref} className="x-tree" nodes={nodes} defaultExpanded={["src"]} indentGuides={false} />);
  expect(container.querySelectorAll("[data-tree-guide]").length).toBe(0);
  expect(ref.current?.getAttribute("role")).toBe("tree");
  expect(ref.current?.className).toContain("x-tree");
});

test("tree hover glides one highlight to the hovered row", () => {
  render(<Tree nodes={nodes} defaultExpanded={["src"]} aria-label="P" />);
  const hl = document.querySelector("[data-glide-highlight]") as HTMLElement;
  expect(hl.style.opacity).toBe("0");
  fireEvent.pointerMove(screen.getByRole("treeitem", { name: /main.ts/ }));
  expect(hl.style.opacity).toBe("1");
  fireEvent.pointerLeave(screen.getByRole("tree"));
  expect(hl.style.opacity).toBe("0");
});

test("TrackList: default items, selected state, activation, disabled skipping, ref", async () => {
  const onActivate = vi.fn();
  const ref = { current: null as HTMLDivElement | null };
  render(<TrackList ref={ref} className="x-tl" defaultValue="2" onActivate={onActivate} aria-label="L" items={[
    { id: "1", label: "One" }, { id: "x", label: "Skip", disabled: true }, { id: "2", label: "Two", description: "~/two", trailing: "t" },
  ]} />);
  expect(ref.current?.getAttribute("role")).toBe("listbox");
  expect(screen.getByRole("option", { name: /Two/ }).getAttribute("aria-selected")).toBe("true");
  expect(screen.getByRole("option", { name: /Two/ }).className).toContain("bg-hz-selected");
  screen.getByRole("option", { name: "One" }).focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement?.textContent).toContain("Two");
  await userEvent.keyboard("{Enter}");
  expect(onActivate).toHaveBeenCalledWith("2");
  await userEvent.keyboard("{Home}");
  expect(document.activeElement?.textContent).toBe("One");
});

test("TrackList default renders six projects and dense rows", () => {
  const { rerender } = render(<TrackList />);
  expect(screen.getAllByRole("option")).toHaveLength(6);
  expect(screen.getAllByRole("option")[0].className).toContain("h-hz-list-row");
  rerender(<TrackList dense />);
  expect(screen.getAllByRole("option")[0].className).toContain("h-hz-row");
});

function GlideProbe({ selector }: { selector?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const g = useGlide(ref, selector ? { selector } : undefined);
  return (
    <div ref={ref} data-testid="c" {...g.handlers}>
      <div data-testid="hl" style={g.style} />
      <div data-glide-row data-testid="r1">1</div>
      <div data-glide-row aria-disabled="true" data-testid="r2">2</div>
      <div className="alt" data-testid="r3">3</div>
      <div data-glide-row data-testid="r4">4</div>
    </div>
  );
}

test("useGlide shows on row pointer-move, ignores disabled rows, hides on leave", () => {
  render(<GlideProbe />);
  const hl = screen.getByTestId("hl");
  expect(hl.style.opacity).toBe("0");
  fireEvent.pointerMove(screen.getByTestId("r1"));
  expect(hl.style.opacity).toBe("1");
  expect(hl.style.transition).not.toContain("transform"); // first show appears in place
  fireEvent.pointerMove(screen.getByTestId("r4"));
  expect(hl.style.transition).toContain("transform"); // already visible, another row: glides
  fireEvent.pointerMove(screen.getByTestId("r2"));
  expect(hl.style.opacity).toBe("0");
  fireEvent.pointerMove(screen.getByTestId("r1"));
  fireEvent.pointerLeave(screen.getByTestId("c"));
  expect(hl.style.opacity).toBe("0");
});

test("useGlide follows focus and a custom selector", () => {
  render(<GlideProbe selector=".alt" />);
  const hl = screen.getByTestId("hl");
  fireEvent.pointerMove(screen.getByTestId("r1"));
  expect(hl.style.opacity).toBe("0");
  fireEvent.focus(screen.getByTestId("r3"));
  expect(hl.style.opacity).toBe("1");
  fireEvent.blur(screen.getByTestId("r3"));
  expect(hl.style.opacity).toBe("0");
});

test("useGlide drops transitions under reduced motion", () => {
  const original = window.matchMedia;
  window.matchMedia = ((q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
  try {
    render(<GlideProbe />);
    expect(screen.getByTestId("hl").style.transition).toBe("none");
  } finally {
    window.matchMedia = original;
  }
});

/* Fix round 1 */
function withRects(rectTop: (el: Element) => number, run: () => void) {
  const original = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const top = rectTop(this);
    return { x: 0, y: top, top, left: 0, right: 100, bottom: top + 26, width: 100, height: 26, toJSON() { return this; } } as DOMRect;
  };
  try { run(); } finally { Element.prototype.getBoundingClientRect = original; }
}

test("tree highlight follows its row after a keyboard collapse above it", async () => {
  const original = Element.prototype.getBoundingClientRect;
  const rowTop = (el: Element) => {
    if (el.getAttribute("role") !== "treeitem") return 0;
    return [...document.querySelectorAll("[role=treeitem]")].indexOf(el) * 26;
  };
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const top = rowTop(this);
    return { x: 0, y: top, top, left: 0, right: 100, bottom: top + 26, width: 100, height: 26, toJSON() { return this; } } as DOMRect;
  };
  try {
    render(<Tree nodes={nodes} defaultExpanded={["src"]} aria-label="P" />);
    const hl = document.querySelector("[data-glide-highlight]") as HTMLElement;
    fireEvent.pointerMove(screen.getByRole("treeitem", { name: /README/ })); // index 3 -> 78
    expect(hl.style.transform).toBe("translateY(78px)");
    screen.getByRole("treeitem", { name: /^src/ }).focus(); // focus moves the highlight to src ...
    fireEvent.pointerMove(screen.getByRole("treeitem", { name: /README/ })); // ... so hover README again
    expect(hl.style.transform).toBe("translateY(78px)");
    await userEvent.keyboard("{ArrowLeft}"); // collapses; README is now index 1 -> 26
    await waitFor(() => expect(hl.style.transform).toBe("translateY(26px)"));
  } finally {
    Element.prototype.getBoundingClientRect = original;
  }
});

function RelayoutProbe() {
  const ref = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  const g = useGlide(ref);
  return (
    <div ref={ref} data-testid="c" {...g.handlers}>
      <div data-testid="hl" style={g.style} />
      <button onClick={() => setShift(40)}>shift</button>
      <div data-glide-row data-testid="row" data-y={shift}>row</div>
    </div>
  );
}

test("useGlide re-measures after a re-render, on resize and on animationend; hides when the row is removed", () => {
  const roCallbacks: Array<() => void> = [];
  const OriginalRO = globalThis.ResizeObserver;
  (globalThis as any).ResizeObserver = class { constructor(cb: () => void) { roCallbacks.push(cb); } observe() {} unobserve() {} disconnect() {} };
  let y = 0;
  withRects((el) => (el.getAttribute("data-testid") === "row" ? y + Number(el.getAttribute("data-y")) : 0), () => {
    try {
      render(<RelayoutProbe />);
      const hl = screen.getByTestId("hl");
      fireEvent.pointerMove(screen.getByTestId("row"));
      expect(hl.style.transform).toBe("translateY(0px)");
      fireEvent.click(screen.getByText("shift")); // re-render moves the row
      expect(hl.style.transform).toBe("translateY(40px)");
      y = 10;
      act(() => roCallbacks.forEach((cb) => cb())); // container resized
      expect(hl.style.transform).toBe("translateY(50px)");
      y = 20;
      fireEvent.animationEnd(screen.getByTestId("c"));
      expect(hl.style.transform).toBe("translateY(60px)");
      screen.getByTestId("row").remove();
      fireEvent.animationEnd(screen.getByTestId("c"));
      expect(hl.style.opacity).toBe("0");
    } finally {
      (globalThis as any).ResizeObserver = OriginalRO;
    }
  });
});

test("expanded treeitem owns its group", () => {
  render(<Tree nodes={nodes} defaultExpanded={["src"]} aria-label="P" />);
  const src = screen.getByRole("treeitem", { name: /^src/ });
  const id = src.getAttribute("aria-owns");
  expect(id).toBeTruthy();
  const group = document.getElementById(id as string);
  expect(group?.getAttribute("role")).toBe("group");
  expect(group?.contains(screen.getByRole("treeitem", { name: /App.tsx/ }))).toBe(true);
  expect(screen.getByRole("treeitem", { name: /README/ }).getAttribute("aria-owns")).toBeNull();
});

test("Tree: clicking a disabled row does not take focus; focus on one falls back to the tab stop", async () => {
  const list = [{ id: "a", label: "alpha" }, { id: "b", label: "beta", disabled: true }, { id: "c", label: "gamma" }];
  render(<Tree nodes={list} aria-label="P" />);
  screen.getByRole("treeitem", { name: /alpha/ }).focus();
  await userEvent.click(screen.getByRole("treeitem", { name: /beta/ }));
  expect(document.activeElement?.textContent).toContain("alpha");
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement?.textContent).toContain("gamma");
  screen.getByRole("treeitem", { name: /beta/ }).focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement?.textContent).toContain("gamma"); // tab stop is gamma (selection follows focus); ArrowDown stays at the end
  await userEvent.keyboard("{Home}");
  expect(document.activeElement?.textContent).toContain("alpha");
});

test("TrackList: clicking a disabled row does not take focus; focus on one falls back to the tab stop", async () => {
  render(<TrackList aria-label="L" items={[{ id: "1", label: "One" }, { id: "x", label: "Skip", disabled: true }, { id: "2", label: "Two" }]} />);
  screen.getByRole("option", { name: "One" }).focus();
  await userEvent.click(screen.getByRole("option", { name: "Skip" }));
  expect(document.activeElement?.textContent).toBe("One");
  screen.getByRole("option", { name: "Skip" }).focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement?.textContent).toBe("Two");
});

test("node ids with spaces keep valid aria-labelledby / aria-owns links", () => {
  render(<Tree nodes={[{ id: "My Folder", label: "My Folder", kind: "folder", children: [{ id: "My Folder/a b.txt", label: "a b.txt", kind: "md", status: "modified" }] }]} defaultExpanded={["My Folder"]} aria-label="P" />);
  for (const item of screen.getAllByRole("treeitem")) {
    for (const attr of ["aria-labelledby", "aria-owns"]) {
      const v = item.getAttribute(attr);
      if (v) { expect(v).not.toMatch(/\s/); expect(document.getElementById(v)).toBeTruthy(); }
    }
  }
  expect(screen.getByRole("treeitem", { name: /^a b\.txt/ })).toBeTruthy();
});
