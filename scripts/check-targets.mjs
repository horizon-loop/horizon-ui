// WCAG 2.5.8 Target Size (Minimum, AA) audit over every playground section × control size × density.
// A pointer target passes when its box is >= 24×24 CSS px, or when a 24px-diameter circle centred on it
// intersects no other target's box and no other undersized target's circle (ancestor/descendant targets ignored).
// Inline links in a sentence are exempt; other exceptions come from scripts/check-targets.allow.json.
//
//   node scripts/check-targets.mjs [--size small,regular,large] [--density comfortable,compact] [--section a,b] [--json out.json]
import { chromium } from "playwright";
import { createServer } from "vite";
import { readFileSync, writeFileSync } from "node:fs";

const SIZES = ["small", "regular", "large"];
const DENSITIES = ["comfortable", "compact"];
const EXCEPTIONS = ["equivalent", "inline", "essential", "user-agent"];
const WORKERS = 4;

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const v = args[i + 1];
  if (!v || v.startsWith("--")) throw new Error(`--${name} needs a value`);
  return v;
};
const list = (name, all) => {
  const v = flag(name);
  if (!v) return all;
  const picked = v.split(",").map((s) => s.trim()).filter(Boolean);
  const bad = picked.filter((p) => !all.includes(p));
  if (bad.length) throw new Error(`unknown --${name}: ${bad.join(", ")} (known: ${all.join(", ")})`);
  return picked;
};

const allowPath = new URL("./check-targets.allow.json", import.meta.url);
const allow = JSON.parse(readFileSync(allowPath, "utf8")).map((entry, i) => {
  const where = `check-targets.allow.json[${i}]`;
  if (!entry.reason?.trim()) throw new Error(`${where}: every entry needs a reason`);
  if (!EXCEPTIONS.includes(entry.exception)) throw new Error(`${where}: exception must be one of ${EXCEPTIONS.join(", ")}`);
  const m = entry.match ?? {};
  if (!m.role && !m.name && !m.section) throw new Error(`${where}: match needs role, name or section`);
  return { ...entry, nameRe: m.name ? new RegExp(m.name) : null };
});
const allowed = (f) =>
  allow.find(({ match: m, nameRe }) => (!m.role || m.role === f.role) && (!nameRe || nameRe.test(f.name)) && (!m.section || m.section === f.section));

/** Runs in the page: returns every undersized target with its verdict. */
function audit() {
  const SEL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=menuitemcheckbox],[role=menuitemradio],[role=option],[role=checkbox],[role=radio],[role=switch],[role=slider],[role=treeitem],[role=gridcell][tabindex],[role=combobox],[role=row][tabindex],[tabindex="0"],[onclick]';
  const MIN = 24 - 0.01;
  const visible = (e) => {
    if (e.matches(":disabled,[aria-disabled=true],[data-disabled]")) return false;
    const cs = getComputedStyle(e);
    if (cs.visibility === "hidden" || cs.display === "none" || cs.pointerEvents === "none" || Number(cs.opacity) === 0) return false;
    const r = e.getBoundingClientRect();
    // <= 1px or clipped away: visually-hidden native inputs (Radix bubble inputs)
    if (r.width <= 1 || r.height <= 1 || cs.clip === "rect(0px, 0px, 0px, 0px)" || cs.clipPath === "inset(50%)") return false;
    return true;
  };
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
  const T = [...document.querySelectorAll(SEL)].filter(visible).map((e) => ({ e, r: box(e) }));
  const undersized = (r) => r.w < MIN || r.h < MIN;
  const small = T.filter((t) => undersized(t.r));
  const related = (a, b) => a.contains(b) || b.contains(a);
  const dist2 = (cx, cy, r) => { const nx = Math.max(r.x, Math.min(cx, r.x + r.w)), ny = Math.max(r.y, Math.min(cy, r.y + r.h)); return (cx - nx) ** 2 + (cy - ny) ** 2; };
  const text = (e) => (e?.textContent ?? "").trim().replace(/\s+/g, " ");
  const name = (e) => {
    const lb = e.getAttribute("aria-labelledby");
    return (e.getAttribute("aria-label") || (lb && lb.split(/\s+/).map((i) => text(document.getElementById(i))).join(" ").trim()) || text(e) || e.getAttribute("title") || e.getAttribute("placeholder") || "").trim();
  };
  const role = (e) => e.getAttribute("role") || e.tagName.toLowerCase();
  const desc = (e) => `${role(e)} "${name(e).slice(0, 40)}"`;
  const inline = (e) => e.tagName === "A" && !!e.closest("p,li") && getComputedStyle(e).display === "inline";
  // Clicking an associated <label> activates the control, so control ∪ label is the effective target.
  const labels = (e) => {
    const out = new Set();
    const wrap = e.closest("label");
    if (wrap) out.add(wrap);
    if (e.id) document.querySelectorAll(`label[for="${CSS.escape(e.id)}"]`).forEach((l) => out.add(l));
    (e.getAttribute("aria-labelledby") ?? "").split(/\s+/).forEach((i) => { const l = i && document.getElementById(i); if (l?.tagName === "LABEL") out.add(l); });
    return [...out].filter(visible);
  };
  const union = (rs) => { const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y)); return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y }; };
  // Spacing test: the 24px circle centred on `r` hits no other target box nor another undersized target's circle.
  const conflict = (t, r, ignore) => {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const free = (o) => o !== t && !related(o.e, t.e) && !ignore.some((l) => related(o.e, l));
    return T.find((o) => free(o) && dist2(cx, cy, o.r) < 144 - 0.01)
      ?? small.find((o) => free(o) && (o.r.x + o.r.w / 2 - cx) ** 2 + (o.r.y + o.r.h / 2 - cy) ** 2 < 576 - 0.01);
  };
  return small.map((t) => {
    const ls = labels(t.e);
    const r = ls.length ? union([t.r, ...ls.map(box)]) : t.r;
    const hit = undersized(r) ? conflict(t, r, ls) : undefined;
    const verdict = !hit ? (ls.length && !undersized(r) ? "label" : "spacing") : inline(t.e) ? "inline" : "fail";
    const cls = (t.e.className?.baseVal ?? t.e.className ?? "").toString().trim();
    return { role: role(t.e), name: name(t.e).replace(/\s+/g, " ").slice(0, 120), w: +t.r.w.toFixed(1), h: +t.r.h.toFixed(1), verdict, cls: cls.slice(0, 200), conflict: hit ? desc(hit.e) : null };
  });
}

const t0 = performance.now();
process.env.VITE_CONFIG_NATIVE_IGNORE_WARNING ??= "true"; // playground config uses __dirname; irrelevant here
const server = await createServer({ configFile: "playground/vite.config.ts", logLevel: "warn", server: { port: 0, strictPort: false } });
let browser;
try {
  await server.listen();
  const base = `http://localhost:${server.httpServer.address().port}`;
  browser = await chromium.launch();
  const pages = await Promise.all(Array.from({ length: WORKERS }, () => browser.newPage({ viewport: { width: 1280, height: 900 } })));
  await pages[0].goto(`${base}/?list=1`);
  const all = JSON.parse(await pages[0].locator("#section-ids").textContent());
  const viewports = JSON.parse(await pages[0].locator("#section-viewports").textContent());
  const settle = JSON.parse(await pages[0].locator("#section-settle").textContent());
  const viewportOf = (id) => viewports[id] ?? { width: 1280, height: id.startsWith("overlays-") ? 1500 : 900 };

  const sections = list("section", all), sizes = list("size", SIZES), densities = list("density", DENSITIES);
  const jsonOut = flag("json");
  const combos = sizes.flatMap((size) => densities.map((density) => ({ size, density })));
  const jobs = combos.flatMap((c) => sections.map((section) => ({ ...c, section })));

  const findings = [];
  const errors = [];
  let next = 0;
  await Promise.all(pages.map(async (page) => {
    while (next < jobs.length) {
      const { section, size, density } = jobs[next++];
      const vp = viewportOf(section);
      await page.setViewportSize(vp);
      await page.goto(`${base}/?section=${section}&theme=light&density=${density}&size=${size}${viewports[section] ? `&w=${vp.width}` : ""}`);
      const ready = await page.waitForSelector('[data-ready="true"], [data-ready="error"]', { timeout: 30000 });
      if ((await ready.getAttribute("data-ready")) === "error") { errors.push(`${section} (${size}/${density}): data-ready=error`); continue; }
      await page.waitForTimeout(settle[section] ?? 350);
      for (const f of await page.evaluate(audit)) {
        const a = f.verdict === "fail" ? allowed({ ...f, section }) : undefined;
        findings.push({ section, size, density, ...f, ...(a && { verdict: "allowed", exception: a.exception, reason: a.reason }) });
      }
    }
  }));

  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(findings, null, 1));
  const fails = findings.filter((f) => f.verdict === "fail");

  // Group failures by (role, dimensions, class prefix).
  const groups = new Map();
  for (const f of fails) {
    const prefix = f.cls.split(/\s+/).slice(0, 3).join(" ");
    const key = `${f.role} ${f.w}×${f.h} [${prefix}]`;
    const g = groups.get(key) ?? { key, count: 0, names: new Set(), sections: new Set(), combos: new Set(), conflicts: new Set() };
    g.count++;
    if (f.name) g.names.add(f.name.slice(0, 40));
    g.sections.add(f.section);
    g.combos.add(`${f.size}/${f.density}`);
    if (f.conflict) g.conflicts.add(f.conflict);
    groups.set(key, g);
  }
  const few = (s, n = 3) => { const a = [...s]; return a.slice(0, n).join(", ") + (a.length > n ? `, … +${a.length - n}` : ""); };
  for (const g of [...groups.values()].sort((a, b) => b.count - a.count)) {
    console.log(`✗ ${g.count}× ${g.key}`);
    if (g.names.size) console.log(`    names:    ${few(g.names)}`);
    console.log(`    sections: ${few(g.sections, 4)}`);
    console.log(`    combos:   ${[...g.combos].join(", ")}`);
    if (g.conflicts.size) console.log(`    crowds:   ${few(g.conflicts, 2)}`);
  }
  for (const { size, density } of combos) {
    const c = findings.filter((f) => f.size === size && f.density === density);
    const n = (v) => c.filter((f) => f.verdict === v).length;
    console.log(`${size}/${density}: undersized ${c.length}, spacing-ok ${n("spacing")}, label ${n("label")}, inline ${n("inline")}, allowlisted ${n("allowed")}, FAIL ${n("fail")}`);
  }
  for (const e of errors) console.error(`✗ ${e}`);
  console.log(`${jobs.length} pages in ${((performance.now() - t0) / 1000).toFixed(1)}s${jsonOut ? `, findings → ${jsonOut}` : ""}`);
  if (fails.length || errors.length) process.exitCode = 1;
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exitCode = 1;
} finally {
  await browser?.close();
  await server.close();
}
