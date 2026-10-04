import { render, screen } from "@testing-library/react";
import { HorizonProvider, useHorizon } from "../../src";

function Probe() { const h = useHorizon(); return <span>{h.theme}/{h.density}/{String(h.reducedMotion)}</span>; }

test("sets theme and density attributes and exposes them via useHorizon", () => {
  const { container } = render(<HorizonProvider theme="dark" density="compact" reducedMotion><Probe /></HorizonProvider>);
  const root = container.firstElementChild as HTMLElement;
  expect(root.className).toContain("hz-root");
  expect(root.dataset.hzTheme).toBe("dark");
  expect(root.dataset.hzDensity).toBe("compact");
  expect(root.dataset.hzReducedMotion).toBe("true");
  expect(screen.getByText("dark/compact/true")).toBeTruthy();
});

test("nested providers override per subtree", () => {
  render(<HorizonProvider theme="light"><HorizonProvider theme="dark"><Probe /></HorizonProvider></HorizonProvider>);
  expect(screen.getByText(/^dark\//)).toBeTruthy();
});

test("nested provider without props inherits from the parent", () => {
  const { container } = render(
    <HorizonProvider theme="dark" density="compact" reducedMotion>
      <HorizonProvider><Probe /></HorizonProvider>
    </HorizonProvider>,
  );
  expect(screen.getByText("dark/compact/true")).toBeTruthy();
  const inner = container.querySelectorAll(".hz-root")[1] as HTMLElement;
  expect(inner.dataset.hzTheme).toBe("dark");
  expect(inner.dataset.hzDensity).toBe("compact");
});

test("top-level defaults are light / comfortable / false", () => {
  render(<HorizonProvider><Probe /></HorizonProvider>);
  expect(screen.getByText("light/comfortable/false")).toBeTruthy();
});
