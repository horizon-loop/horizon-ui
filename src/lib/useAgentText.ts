import { useEffect, useRef, type RefObject } from "react";
import { changeDetails, type ChangeDetails } from "./changeDetails";
import { useAgentNode } from "./useAgentNode";

type TextElement = HTMLInputElement | HTMLTextAreaElement;

/** Writes a field's text the way typing does: the native value setter, then an `input` event, so React's onChange fires
 * for controlled and uncontrolled fields alike. */
export function setNativeValue(el: TextElement, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

/** A text field's side of the agent bridge and of `onValueChange(value, details)`. Registers the field (`setValue`,
 * `clear`); call the returned `changed(value)` from the field's onChange: it reports the change with its source and
 * returns false when `details.cancel()` kept the old text (the field is put back). */
export function useAgentText(
  kind: string,
  el: RefObject<TextElement | null>,
  onValueChange: ((value: string, details: ChangeDetails) => void) | undefined,
  disabled?: boolean,
): (value: string) => boolean {
  const agentWrite = useRef(false);
  const last = useRef<string | undefined>(undefined);
  useEffect(() => { last.current ??= el.current?.value ?? ""; });
  const write = (value: string) => {
    const node = el.current;
    if (!node) return;
    agentWrite.current = true;
    try {
      setNativeValue(node, value);
    } finally {
      agentWrite.current = false;
    }
  };
  const sync = useAgentNode(() => ({
    kind,
    element: el,
    disabled,
    state: { value: el.current?.value ?? "" },
    actions: { setValue: (value: string) => write(value), clear: () => write("") },
  }));
  return (value) => {
    const details = changeDetails(agentWrite.current ? "agent" : "user");
    onValueChange?.(value, details);
    const node = el.current;
    if (details.cancelled) {
      if (node && last.current !== undefined) {
        const proto = node instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(node, last.current);
      }
      return false;
    }
    last.current = value;
    sync();
    return true;
  };
}
