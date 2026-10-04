import type React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button, HorizonProvider, IconButton, Spinner } from "../../src";

test("defaults: secondary keycap md pill with label", () => {
  render(<Button />);
  const b = screen.getByRole("button", { name: "Button" });
  expect(b.className).toContain("h-hz-control-md");
  expect(b.className).toContain("hz-key");
  expect(b.className).toContain("rounded-full");
});

test("variants map to distinct classes", () => {
  const { rerender } = render(<Button variant="primary">Run</Button>);
  expect(screen.getByRole("button").className).toContain("bg-hz-ink");
  rerender(<Button variant="accent">Accept</Button>);
  expect(screen.getByRole("button").className).toContain("bg-hz-accent");
  rerender(<Button variant="soft">Skip</Button>);
  expect(screen.getByRole("button").className).toContain("bg-hz-hover-2");
  rerender(<Button variant="danger">Delete</Button>);
  expect(screen.getByRole("button").className).toContain("bg-hz-danger");
  rerender(<Button variant="ai">Ask AI</Button>);
  expect(screen.getByRole("button").className).toContain("bg-hz-ai");
});

test("state prop renders the static state", () => {
  render(<Button state="focused">Save</Button>);
  expect(screen.getByRole("button").hasAttribute("data-hz-focused")).toBe(true);
});

test("keycap hover and pressed go through attributes, never key-down classes", () => {
  const { rerender } = render(<Button state="hover">Save</Button>);
  expect(screen.getByRole("button").hasAttribute("data-hz-hover")).toBe(true);
  rerender(<Button state="pressed">Save</Button>);
  const b = screen.getByRole("button");
  expect(b.hasAttribute("data-pressed")).toBe(true);
  expect(b.className).not.toContain("bg-hz-key-down");
  expect(b.className).not.toContain("shadow-hz-key-down");
});

test("loading disables clicks and sets aria-busy", async () => {
  const onClick = vi.fn();
  render(<Button loading onClick={onClick}>Deploy</Button>);
  const b = screen.getByRole("button");
  expect(b.getAttribute("aria-busy")).toBe("true");
  await userEvent.click(b);
  expect(onClick).not.toHaveBeenCalled();
});

test("click fires when idle; ref and className are honoured", async () => {
  const onClick = vi.fn();
  const ref = { current: null as HTMLButtonElement | null };
  render(<Button ref={ref} className="w-40" onClick={onClick} leading={<i data-testid="lead" />} trailing={<i data-testid="trail" />}>Go</Button>);
  await userEvent.click(screen.getByRole("button"));
  expect(onClick).toHaveBeenCalledOnce();
  expect(ref.current).toBe(screen.getByRole("button"));
  expect(ref.current!.className).toContain("w-40");
  expect(screen.getByTestId("lead")).toBeTruthy();
  expect(screen.getByTestId("trail")).toBeTruthy();
});

test("IconButton has an accessible name and selected state", () => {
  render(<HorizonProvider><IconButton label="Filter" selected /></HorizonProvider>);
  const b = screen.getByRole("button", { name: "Filter" });
  expect(b.getAttribute("aria-pressed")).toBe("true");
});

test("IconButton selected: ghost is sunken by class, secondary relies on the keycap hook", () => {
  const wrap = (n: React.ReactNode) => <HorizonProvider>{n}</HorizonProvider>;
  const { rerender } = render(wrap(<IconButton selected />));
  expect(screen.getByRole("button").className).toContain("bg-hz-key-down");
  rerender(wrap(<IconButton variant="secondary" selected />));
  const b = screen.getByRole("button");
  expect(b.className).toContain("hz-key");
  expect(b.className).not.toContain("bg-hz-key-down");
  expect(b.getAttribute("aria-pressed")).toBe("true");
});

test("IconButton defaults to Settings label and unset aria-pressed", () => {
  render(<HorizonProvider><IconButton /></HorizonProvider>);
  expect(screen.getByRole("button", { name: "Settings" }).hasAttribute("aria-pressed")).toBe(false);
});

test("Spinner renders an svg with the spin animation", () => {
  const { container } = render(<Spinner />);
  expect(container.querySelector("svg")!.getAttribute("class")).toContain("hz-animate-spin");
});

test("IconButton ai selected shows a ring and aria-pressed", () => {
  render(<HorizonProvider><IconButton variant="ai" selected /></HorizonProvider>);
  const b = screen.getByRole("button");
  expect(b.className).toContain("ring-hz-ai-2");
  expect(b.getAttribute("aria-pressed")).toBe("true");
});

test("loading submit button does not submit, is aria-disabled and stays focusable", async () => {
  const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
  const onClick = vi.fn();
  render(<form onSubmit={onSubmit}><Button type="submit" loading onClick={onClick}>Save</Button></form>);
  const b = screen.getByRole("button");
  await userEvent.click(b);
  expect(onSubmit).not.toHaveBeenCalled();
  expect(onClick).not.toHaveBeenCalled();
  expect(b.getAttribute("aria-disabled")).toBe("true");
  b.focus();
  expect(document.activeElement).toBe(b);
});
