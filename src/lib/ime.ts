/** True while an input method editor is composing: Enter, Tab, arrows and Escape then belong to the IME, not to the widget. */
export function isComposing(e: { nativeEvent: { isComposing?: boolean }; keyCode?: number }): boolean {
  return !!e.nativeEvent.isComposing || e.keyCode === 229;
}
