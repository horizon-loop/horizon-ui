import { render } from "@testing-library/react";
import { Icons, FileIcon, fileKindFromName } from "../../src";

test("icons render 16px currentColor svgs with stroke 1.6", () => {
  const names = Object.keys(Icons);
  expect(names.length).toBeGreaterThanOrEqual(150);
  for (const n of names) {
    const I = (Icons as Record<string, React.FC<any>>)[n];
    const { container, unmount } = render(<I />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("width"), n).toBe("16");
    expect(svg.getAttribute("stroke"), n).toBe("currentColor");
    expect(svg.getAttribute("stroke-width"), n).toBe("1.6");
    unmount();
  }
});

test("size prop and aria-label", () => {
  const { container } = render(<Icons.Search size={20} aria-label="Search" />);
  const svg = container.querySelector("svg")!;
  expect(svg.getAttribute("width")).toBe("20");
  expect(svg.getAttribute("role")).toBe("img");
});

test("icons are aria-hidden unless labelled", () => {
  const { container } = render(<Icons.Search />);
  expect(container.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
});

test("fileKindFromName maps extensions and special names", () => {
  expect(fileKindFromName("InvoiceService.kt")).toBe("kotlin");
  expect(fileKindFromName("App.tsx")).toBe("tsx");
  expect(fileKindFromName("Dockerfile")).toBe("docker");
  expect(fileKindFromName("package-lock.json")).toBe("lock");
  expect(fileKindFromName(".gitignore")).toBe("git");
  expect(fileKindFromName("notes")).toBe("file");
});

test("FileIcon renders a monogram badge with its colour", () => {
  const { container } = render(<FileIcon kind="kotlin" />);
  expect(container.textContent).toBe("KT");
  expect(container.innerHTML).toContain("bg-hz-cat-2");
});

test("FileIcon renders with zero props and glyph kinds render svgs", () => {
  const { container } = render(<FileIcon />);
  expect(container.querySelector("svg")).not.toBeNull();
  const f = render(<FileIcon kind="source-folder" />);
  expect(f.container.innerHTML).toContain("text-hz-cat-1");
});

test("FileIcon forwards ref and props on badge and glyph roots", () => {
  const r1 = { current: null as HTMLElement | null };
  const a = render(<FileIcon kind="go" ref={r1} data-x="1" />);
  expect(r1.current?.getAttribute("data-x")).toBe("1");
  expect(a.container.innerHTML).toContain("text-hz-fg-on-accent");
  expect(a.container.innerHTML).not.toContain("text-white");
  const r2 = { current: null as HTMLElement | null };
  render(<FileIcon kind="folder" ref={r2} data-y="2" />);
  expect(r2.current?.getAttribute("data-y")).toBe("2");
});
