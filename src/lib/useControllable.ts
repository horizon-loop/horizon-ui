import { useCallback, useRef, useState } from "react";
import { changeDetails, type ChangeDetails, type ChangeSource } from "./changeDetails";

/** State a parent may control (`value`) or leave to the component (`defaultValue`). The setter calls `onChange(v, details)`
 * first and updates only when the callback didn't call `details.cancel()`; it returns whether the change went through.
 * `source` says who asked for it ("user" unless an agent did). A component that hands its setter to an inner component's
 * `on…Change` gets the inner details here: their source carries through, and a cancel here cancels the inner change too. */
export function useControllable<T>(opts: {
  value?: T;
  defaultValue: T;
  onChange?: (v: T, details: ChangeDetails) => void;
}): [T, (v: T, source?: ChangeSource | ChangeDetails) => boolean] {
  const { value, defaultValue, onChange } = opts;
  const [inner, setInner] = useState<T>(defaultValue);
  const controlled = value !== undefined;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const set = useCallback(
    (v: T, source: ChangeSource | ChangeDetails = "user") => {
      const inner = typeof source === "object" ? source : undefined;
      const details = changeDetails(typeof source === "object" ? source.source : source);
      onChangeRef.current?.(v, details);
      if (details.cancelled) {
        inner?.cancel();
        return false;
      }
      if (!controlled) setInner(v);
      return true;
    },
    [controlled],
  );
  return [controlled ? (value as T) : inner, set];
}
