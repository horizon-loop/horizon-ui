/* query({ text, within, kind, from }): finds components and their choices without listing the page. A list's choices come
 * from its data, so query never opens a popup to read them. */
import type { Bridge } from "./createAgent";
import { hasWords, norm, words } from "./names";
import { describe, SNAPSHOT_CAP, visibleViews, type View } from "./snapshot";
import type { AgentComponent, QueryInput, QueryResult } from "./types";

const PAGE = 50;

const matchItem = (text: string) => (it: { value: string; label: string }) => norm(it.label).includes(norm(text)) || it.value.includes(text);

export async function query(bridge: Bridge, input: QueryInput): Promise<QueryResult> {
  if (!input || typeof input !== "object") return { error: "query takes { text?, within?, kind?, from? }." };
  const { text, within, kind, from } = input;
  if (input.closed) return { error: "closed isn't available in this release: select the tab or open the section with act, then query again." };
  if (from != null && within == null) return { error: "from reads on through one list: give within too." };
  if (text == null && within == null && kind == null) return { error: "query needs text, within or kind." };
  const vs = visibleViews(bridge);

  if (within != null) {
    const named = /^c\d+$/.test(within) ? vs.filter((v) => v.entry.ref === within) : vs.filter((v) => hasWords(v.label, words(within)));
    const lists = named.length > 1 ? named.filter((v) => v.spec.items?.length) : named;
    if (!lists.length) return { error: `"${within}" names no component on the page.` };
    if (lists.length > 1) return { error: `"${within}" names ${lists.length} components: ${lists.map((v) => `${v.entry.ref} ${v.label ?? v.spec.kind}`).join(", ")}. Use a ref.` };
    const entry = describe(lists[0], true);
    const all = (lists[0].spec.items ?? []).filter(text != null ? matchItem(text) : () => true);
    const start = Math.max(0, from ?? 0);
    const page = all.slice(start, start + PAGE).map(({ value, label }) => ({ value, label }));
    delete entry.more;
    entry.items = page;
    if (all.length > start + page.length) entry.more = all.length - start - page.length;
    if (!lists[0].spec.items) entry.note = "Its choices aren't listed: act's setValue takes an item's label.";
    return [entry];
  }

  const out: AgentComponent[] = [];
  const keep = (v: View) => kind == null || norm(v.spec.kind) === norm(kind);
  for (const v of vs) {
    if (!keep(v)) continue;
    if (text == null) { out.push(describe(v, true)); continue; }
    const named = hasWords(v.label, words(text)) || hasWords(v.row, words(text));
    const items = v.spec.items?.filter(matchItem(text)) ?? [];
    if (!named && !items.length) continue;
    const entry = describe(v, true);
    if (!named && items.length) {
      delete entry.more;
      entry.items = items.slice(0, PAGE).map(({ value, label }) => ({ value, label }));
      if (items.length > PAGE) entry.more = items.length - PAGE;
    }
    out.push(entry);
  }
  for (const r of bridge.remembered) {
    if (kind != null && norm(r.component) !== norm(kind)) continue;
    if (text != null && !hasWords(r.label, words(text)) && !hasWords(r.row as string | undefined, words(text))) continue;
    out.push({ ...r });
  }
  if (out.length <= SNAPSHOT_CAP) return out;
  return [...out.slice(0, SNAPSHOT_CAP - 1), { ref: "more", component: "more", more: out.length - SNAPSHOT_CAP + 1, use: "query", actions: [] }];
}
