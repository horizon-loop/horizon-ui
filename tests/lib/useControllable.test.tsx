import { renderHook, act } from "@testing-library/react";
import { useControllable } from "../../src/lib/useControllable";

test("uncontrolled: holds its own state and calls onChange", () => {
  const onChange = vi.fn();
  const { result } = renderHook(() => useControllable({ defaultValue: 1, onChange }));
  act(() => result.current[1](2));
  expect(result.current[0]).toBe(2);
  expect(onChange).toHaveBeenCalledWith(2);
});

test("controlled: value prop wins, setter only calls onChange", () => {
  const onChange = vi.fn();
  const { result } = renderHook(() => useControllable({ value: 5, defaultValue: 1, onChange }));
  act(() => result.current[1](9));
  expect(result.current[0]).toBe(5);
  expect(onChange).toHaveBeenCalledWith(9);
});
