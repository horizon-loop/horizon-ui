const KEY: Record<string, string> = {
  "⌘": "Meta", "⇧": "Shift", "⌥": "Alt", "⌃": "Control", "↵": "Enter", "⏎": "Enter", "⎋": "Escape", "⇥": "Tab", "⌫": "Backspace", "⌦": "Delete",
  "←": "ArrowLeft", "→": "ArrowRight", "↑": "ArrowUp", "↓": "ArrowDown", Space: "Space",
};

/** Maps one key (a glyph or a name) to its `aria-keyshortcuts` token: letters uppercase, glyphs to their key names. */
function token(k: string): string {
  const t = k.trim();
  return KEY[t] ?? (t.length === 1 ? t.toUpperCase() : t);
}

const MODIFIERS = new Set(["⌘", "⇧", "⌥", "⌃"]);

/**
 * Converts shortcut glyphs to an `aria-keyshortcuts` value: `"⌘⇧C"` or `["⌘", "⇧", "C"]` becomes `"Meta+Shift+C"`.
 * In a string, leading modifier glyphs are split off and the rest is one key ("⌘F2" is Meta+F2).
 * Visible glyphs are `aria-hidden`; this is what assistive tech gets instead.
 */
export function toAriaKeyshortcuts(glyphs: string | string[]): string {
  let keys: string[];
  if (Array.isArray(glyphs)) keys = glyphs;
  else {
    const chars = [...glyphs];
    let n = 0;
    while (n < chars.length - 1 && MODIFIERS.has(chars[n])) n++;
    keys = [...chars.slice(0, n), chars.slice(n).join("")];
  }
  return keys.map(token).join("+");
}
