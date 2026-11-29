import { Fragment, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { IconButton, Icons, Kbd, SegmentedControl, SYNTAX_CLASS, highlight, toast } from "@horizonloop/ui";
import type { Language } from "@horizonloop/ui";
import type { KeyRow, PropDoc } from "./data";

/** JSDoc text with its `code` spans. */
export function Prose({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(`[^`]+`)/);
  return (
    <p className={className}>
      {parts.map((p, i) => (p.startsWith("`") && p.endsWith("`") && p.length > 1 ? <code key={i} className="doc-ic">{p.slice(1, -1)}</code> : p))}
    </p>
  );
}

export function copyText(text: string, what: string) {
  navigator.clipboard?.writeText(text).then(
    () => toast.success("Copied to the clipboard", { description: what, duration: 2500 }),
    () => {},
  );
}

export function Highlighted({ code, language }: { code: string; language: Language }) {
  const lines = useMemo(() => highlight(code.replace(/\n$/, ""), language), [code, language]);
  return (
    <pre className="doc-pre">
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && "\n"}
          {line.tokens.map((t, j) => <span key={j} className={SYNTAX_CLASS[t.kind ?? "plain"]}>{t.text}</span>)}
        </Fragment>
      ))}
    </pre>
  );
}

export interface CodeTab { tab: string; file: string; language: Language; code: string }

/** A code card: language tabs (when there is more than one), the file name and a copy key, over the highlighted code. */
export function CodeCard({ tabs, id, className }: { tabs: CodeTab[]; id?: string; className?: string }) {
  const [at, setAt] = useState(tabs[0].tab);
  useEffect(() => setAt(tabs[0].tab), [tabs]);
  const cur = tabs.find((t) => t.tab === at) ?? tabs[0];
  return (
    <section id={id} className={`doc-card doc-code ${className ?? ""}`}>
      <div className="doc-bar">
        {tabs.length > 1 ? (
          <SegmentedControl size="sm" aria-label="Language" value={cur.tab} onValueChange={setAt} options={tabs.map((t) => ({ value: t.tab, label: t.tab }))} />
        ) : (
          <span className="doc-lang">{cur.tab}</span>
        )}
        <span className="doc-file">{cur.file}</span>
        <IconButton variant="ghost" size="sm" label="Copy code" icon={<Icons.Copy />} onClick={() => copyText(cur.code, cur.file)} />
      </div>
      <Highlighted code={cur.code} language={cur.language} />
    </section>
  );
}

const DASH = <span className="doc-none">–</span>;

/** A prop's type: the code's own text, plus the literal values when the text is an alias (ControlSize → "sm" | "md" | "lg"). */
function TypeCell({ prop }: { prop: PropDoc }) {
  const literal = prop.values && prop.values.map((v) => `"${v}"`).join(" | ");
  return (
    <>
      <code className="doc-type">{prop.type}</code>
      {literal && literal !== prop.type && <code className="doc-type doc-values">{literal}</code>}
    </>
  );
}

function DefaultCell({ prop }: { prop: PropDoc }) {
  if (prop.demo) return <span className="doc-demo" title={prop.default ? `Built-in demo; ${prop.default} once you pass data` : "Built-in demo"}>demo</span>;
  if (prop.default === undefined) return DASH;
  return <code className="doc-type" title={prop.default}>{prop.default}</code>;
}

export function PropsTable({ props, inherits }: { props: PropDoc[]; inherits: string[] }) {
  return (
    <>
      <div className="doc-tablewrap">
        <table className="doc-table doc-props">
          <colgroup><col style={{ width: "20%" }} /><col style={{ width: "26%" }} /><col style={{ width: "16%" }} /><col /></colgroup>
          <thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead>
          <tbody>
            {props.map((p) => (
              <tr key={p.name}>
                <td className="doc-propname">{p.name}{!p.optional && <span className="doc-req" title="Required">required</span>}</td>
                <td><TypeCell prop={p} /></td>
                <td><DefaultCell prop={p} /></td>
                <td>{p.description ? <Prose text={p.description} /> : DASH}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {inherits.length > 0 && (
        <p className="doc-note">Also takes the attributes of {inherits.map((t, i) => <Fragment key={t}>{i > 0 && ", "}<code className="doc-ic">{t}</code></Fragment>)}.</p>
      )}
    </>
  );
}

export function KeyboardTable({ rows }: { rows: KeyRow[] }) {
  return (
    <div className="doc-tablewrap">
      <table className="doc-table">
        <colgroup><col style={{ width: "26%" }} /><col /></colgroup>
        <thead><tr><th>Keys</th><th>Action</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.action}>
              <td><span className="doc-keys">{r.keys.map((k) => <Kbd key={k.join("+")} keys={k} size="md" />)}</span></td>
              <td>
                <Prose text={r.action} />
                {r.prop && <span className="doc-from">from <code className="doc-ic">{r.prop}</code></span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Section({ id, title, children }: { id: string; title: ReactNode; children: ReactNode }) {
  return (
    <section className="doc-sect" aria-labelledby={id}>
      <h2 id={id} className="doc-h2">{title}</h2>
      {children}
    </section>
  );
}
