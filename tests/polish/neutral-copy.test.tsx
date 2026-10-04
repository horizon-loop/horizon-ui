import { render, screen } from "@testing-library/react";
import { ErrorCard, FileIcon, HorizonProvider, ProblemsList, Terminal, Tree, fileKindFromName } from "../../src";

test("generic build config replaces the vendor build file: kind, extension and Tree default", () => {
  expect(fileKindFromName("build.config")).toBe("config");
  expect(fileKindFromName("app.cfg")).toBe("config");
  const { container } = render(<FileIcon kind="config" />);
  expect(container.firstElementChild!.textContent).toBe("CF");
  render(<Tree />);
  expect(screen.getByRole("treeitem", { name: /build\.config/ })).toBeTruthy();
});

test("the Terminal demo summary is the neutral check count", () => {
  render(<HorizonProvider><Terminal /></HorizonProvider>);
  expect(screen.getByText("6 checks · 5 ok · 1 failed")).toBeTruthy();
});

test("compiler-style messages use the neutral 'cannot find' wording", () => {
  render(<HorizonProvider><ProblemsList /></HorizonProvider>);
  expect(screen.getAllByText(/cannot find/i).length).toBeGreaterThan(0);
  expect(document.body.textContent).not.toMatch(/unresolved reference|KDoc/i);
});

test("ErrorCard's stack opens with a neutral location line", () => {
  const { container } = render(<ErrorCard defaultOpen />);
  expect(container.textContent).toContain("InvoiceService.kt:42 — cannot find RateTable");
  expect(container.textContent).not.toMatch(/Unresolved reference|e: RateTable/);
});
