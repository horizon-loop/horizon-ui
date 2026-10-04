/* Boundary-anchored class lookup used by check-classes.tsx. */
const escape = (c: string) => c.replace(/[^a-zA-Z0-9_-]/g, (m) => "\\" + m);
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function classExists(css: string, c: string): boolean {
  return new RegExp("\\." + escapeRegExp(escape(c)) + "(?![A-Za-z0-9_\\\\-])").test(css);
}
