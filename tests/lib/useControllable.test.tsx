import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Switch, type ChangeDetails } from "../../src";
import { useControllable } from "../../src/lib/useControllable";

test("uncontrolled: holds its own state and calls onChange", () => {
  const onChange = vi.fn();
  const { result } = renderHook(() => useControllable({ defaultValue: 1, onChange }));
  act(() => result.current[1](2));
  expect(result.current[0]).toBe(2);
  expect(onChange).toHaveBeenCalledWith(2, expect.objectContaining({ source: "user", cancelled: false }));
});

test("controlled: value prop wins, setter only calls onChange", () => {
  const onChange = vi.fn();
  const { result } = renderHook(() => useControllable({ value: 5, defaultValue: 1, onChange }));
  act(() => result.current[1](9));
  expect(result.current[0]).toBe(5);
  expect(onChange).toHaveBeenCalledWith(9, expect.objectContaining({ source: "user" }));
});

function Probe({ value, onChange, out }: { value?: string; onChange: (v: string, d: ChangeDetails) => void; out: { set?: (v: string, s?: "user" | "agent") => boolean } }) {
  const [current, set] = useControllable({ value, defaultValue: "a", onChange });
  out.set = set;
  return <span data-testid="v">{current}</span>;
}

test("the setter calls onChange with details first, then updates an uncontrolled value", () => {
  const seen: [string, string, string][] = [];
  const out: { set?: (v: string, s?: "user" | "agent") => boolean } = {};
  render(<Probe out={out} onChange={(v, d) => seen.push([v, d.source, screen.getByTestId("v").textContent!])} />);
  let ok = false;
  act(() => { ok = out.set!("b"); });
  expect(ok).toBe(true);
  expect(seen).toEqual([["b", "user", "a"]]);
  expect(screen.getByTestId("v").textContent).toBe("b");
  act(() => { out.set!("c", "agent"); });
  expect(seen[1]).toEqual(["c", "agent", "b"]);
});

test("cancel() keeps an uncontrolled value and the setter reports it", () => {
  const out: { set?: (v: string, s?: "user" | "agent") => boolean } = {};
  render(<Probe out={out} onChange={(_v, d) => d.cancel()} />);
  let ok = true;
  act(() => { ok = out.set!("b"); });
  expect(ok).toBe(false);
  expect(screen.getByTestId("v").textContent).toBe("a");
});

test("a controlled parent that cancels sees cancelled details and keeps its value", async () => {
  const user = userEvent.setup();
  const details: ChangeDetails[] = [];
  function Parent() {
    const [on, setOn] = useState(false);
    return <Switch checked={on} onCheckedChange={(v, d) => { details.push(d); d.cancel(); if (!d.cancelled) setOn(v); }}>Notify</Switch>;
  }
  render(<Parent />);
  await user.click(screen.getByRole("switch", { name: "Notify" }));
  expect(details).toHaveLength(1);
  expect(details[0].source).toBe("user");
  expect(details[0].cancelled).toBe(true);
  expect(screen.getByRole("switch", { name: "Notify" }).getAttribute("aria-checked")).toBe("false");
});
