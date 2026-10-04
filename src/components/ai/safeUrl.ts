/** What a browser sees before it picks a scheme: C0 controls and spaces trimmed from both ends, tab/newline/CR removed, backslashes read as slashes. */
function normalize(url: string): string {
  return url.replace(/^[\u0000- ]+|[\u0000- ]+$/g, "").replace(/[\t\n\r]/g, "").replace(/\\/g, "/");
}

/** R85: only http(s), mailto and relative URLs become links; any other scheme (javascript:, data:, ...) and protocol-relative `//host` render as text. */
export function isSafeUrl(url: string | undefined): url is string {
  if (!url) return false;
  const u = normalize(url);
  if (!u) return false;
  if (u.startsWith("//")) return false;
  if (/^(https?:|mailto:)/i.test(u)) return true;
  return !/^[a-z][a-z0-9+.-]*:/i.test(u);
}

/** External links open in a new tab with a safe rel. */
export function isExternalUrl(url: string): boolean {
  return /^https?:/i.test(normalize(url));
}
