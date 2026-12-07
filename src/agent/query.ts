/* query({ text, within, kind, from }): finds components and their choices without listing the page. A list's choices come
 * from its data, so query never opens a popup to read them. */
import { decide, type Allow } from "./act";
import { lookBehind, offPageEntries } from "./closed";
import type { Bridge } from "./createAgent";
import { hasWords, norm, words } from "./names";
import { describe, SNAPSHOT_CAP, visibleViews, type View } from "./snapshot";
import type { AgentComponent, QueryInput, QueryResult } from "./types";

const PAGE = 50;
/** With closed alone, each closed place shows this many rows. */
const CLOSED_ROWS = 3;

const matchItem = (text: string) => (it: { value: string; label: string }) => norm(it.label).includes(norm(text)) || it.value.includes(text);

export async function query(bridge: Bridge, input: QueryInput, extra?: Allow): Promise<QueryResult> {
  if (!input || typeof input !== "object") return { error: "query takes { text?, within?, kind?, from? }." };
  const { text, within, kind, from } = input;
  if (from != null && within == null) return { error: "from reads on through one list: give within too." };
  if (text == null && within == null && kind == null && !input.closed) return { error: "query needs text, within, kind or closed." };
  const vs = visibleViews(bridge);

  if (within != null) {
    const named = /^c\d+$/.test(within) ? vs.filter((v) => v.entry.ref === within) : vs.filter((v) => hasWords(v.label, words(within)));
    const lists = named.length > 1 ? named.filter((v) => v.items?.length) : named;
    if (!lists.length) return { error: `"${within}" names no component on the page.` };
    if (lists.length > 1) return { error: `"${within}" names ${lists.length} components: ${lists.map((v) => `${v.entry.ref} ${v.label ?? v.spec.kind}`).join(", ")}. Use a ref.` };
    const entry = describe(lists[0], true);
    const all = (lists[0].items ?? []).filter(text != null ? matchItem(text) : () => true);
    const start = Math.max(0, from ?? 0);
    const page = all.slice(start, start + PAGE).map(({ value, label }) => ({ value, label }));
    delete entry.more;
    entry.items = page;
    if (all.length > start + page.length) entry.more = all.length - start - page.length;
    if (!lists[0].items) entry.note = "Its choices aren't listed: act's setValue takes an item's label.";
    return [entry];
  }

  const out: AgentComponent[] = [];
  const keep = (v: View) => kind == null || norm(v.spec.kind) === norm(kind);
  for (const v of vs) {
    if (!keep(v)) continue;
    if (text == null) { out.push(describe(v, true)); continue; }
    const named = hasWords(v.label, words(text)) || hasWords(v.row, words(text));
    const items = v.items?.filter(matchItem(text)) ?? [];
    if (!named && !items.length) continue;
    const entry = describe(v, true);
    if (!named && items.length) {
      delete entry.more;
      entry.items = items.slice(0, PAGE).map(({ value, label }) => ({ value, label }));
      if (items.length > PAGE) entry.more = items.length - PAGE;
    }
    out.push(entry);
  }
  for (const r of input.closed ? [] : bridge.remembered) {
    if (kind != null && norm(r.component) !== norm(kind)) continue;
    if (text != null && !hasWords(r.label, words(text)) && !hasWords(r.row as string | undefined, words(text))) continue;
    out.push({ ...r });
  }
  if (input.closed && within == null) {
    // Open each closed place in turn, read it, put it back. Alone, each place shows its first rows; text or kind filters.
    const alone = text == null && kind == null;
    let left = 0;
    const { looks, error } = await lookBehind(bridge, (a) => decide(bridge, a, undefined, extra), (fresh, place) => {
      const entries = offPageEntries(fresh.filter((v) => keep(v) && (text == null || hasWords(v.label, words(text)) || hasWords(v.row, words(text)))), place);
      if (!alone) return entries;
      left += Math.max(0, entries.length - CLOSED_ROWS);
      return entries.slice(0, CLOSED_ROWS);
    });
    if (error) return { error };
    out.push(...looks.flatMap((l) => l.found));
    if (left) out.push({ ref: "more", component: "more", more: left, use: "query with text and closed: true", actions: [] });
  }
  if (out.length <= SNAPSHOT_CAP) return out;
  return [...out.slice(0, SNAPSHOT_CAP - 1), { ref: "more", component: "more", more: out.length - SNAPSHOT_CAP + 1, use: "query", actions: [] }];
}
