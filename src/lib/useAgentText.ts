import { useRef, type RefObject } from "react";
import { AGENT_WRITE } from "./agentKey";
import { changeDetails, type ChangeDetails } from "./changeDetails";
import { useAgentNode } from "./useAgentNode";

type TextElement = (HTMLInputElement | HTMLTextAreaElement) & { [AGENT_WRITE]?: boolean };

/** A text field's side of the agent bridge and of `onValueChange(value, details)`. Registers the field; call the returned
 * `changed(value)` from the field's onChange: it reports the change with its source and returns false when
 * `details.cancel()` kept the old text (the field is put back). */
export function useAgentText(
  kind: string,
  el: RefObject<TextElement | null>,
  onValueChange: ((value: string, details: ChangeDetails) => void) | undefined,
  disabled?: boolean,
): (value: string) => boolean {
  const last = useRef<string | null>(null);
  const sync = useAgentNode(() => ({ kind, element: el, disabled, state: { value: el.current?.value ?? "" } }));
  return (value) => {
    const node = el.current;
    const details = changeDetails(node?.[AGENT_WRITE] ? "agent" : "user");
    onValueChange?.(value, details);
    if (details.cancelled) {
      if (node) Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node), "value")!.set!.call(node, last.current ?? node.defaultValue);
      return false;
    }
    last.current = value;
    sync();
    return true;
  };
}
