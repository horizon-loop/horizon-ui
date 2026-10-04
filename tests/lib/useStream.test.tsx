import { renderHook, act } from "@testing-library/react";
import { useStream } from "../../src/lib/useStream";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("reveals text over ticks and reports done", () => {
  const onDone = vi.fn();
  const { result } = renderHook(() => useStream({ text: "abcdef", charsPerTick: 2, tickMs: 10, onDone }));
  expect(result.current.shown).toBe("");
  act(() => vi.advanceTimersByTime(10));
  expect(result.current.shown).toBe("ab");
  act(() => vi.advanceTimersByTime(20));
  expect(result.current.shown).toBe("abcdef");
  expect(result.current.done).toBe(true);
  expect(onDone).toHaveBeenCalledTimes(1);
});

test("enabled=false shows full text immediately", () => {
  const { result } = renderHook(() => useStream({ text: "hello", enabled: false }));
  expect(result.current.shown).toBe("hello");
  expect(result.current.done).toBe(true);
});
