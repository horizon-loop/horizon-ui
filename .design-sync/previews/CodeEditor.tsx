import { CodeEditor, HorizonProvider, highlight } from "@horizonloop/ui";

const panel = "flex flex-col overflow-hidden rounded-hz-tray bg-hz-surface shadow-hz-2";
const pad = { padding: 16, paddingBottom: 24 } as const;

const DIFF_SAMPLE = `fun post(item: LineItem, currency: String): Receipt {
    val rate = rates.lookup(currency)
        ?: return Receipt.empty()
        ?: error("no rate for $currency")
    val amount = item.minor * rate.factor`;

export const WithMinimap = () => (
  <div style={pad}>
    <div className={panel} style={{ height: 420 }}>
      <CodeEditor className="flex-1" showMinimap />
    </div>
  </div>
);

export const DiffAndErrorLens = () => (
  <div style={pad}>
    <div className={panel} style={{ height: 160 }}>
      <CodeEditor
        fontSize={12}
        firstLine={9}
        lines={highlight(DIFF_SAMPLE, "kotlin").map((l, i) => ({ ...l, diff: i === 2 ? "remove" as const : i === 3 ? "add" as const : undefined, marker: i === 3 ? "added" as const : i === 2 ? "deleted" as const : undefined }))}
        breakpoints={[10]}
        inlineHints={{ 12: <span className="rounded-full bg-hz-danger-tint px-2 py-0.5 text-hz-danger-fg">no rate for currency</span> }}
      />
    </div>
  </div>
);

export const WrapNoGutter = () => (
  <div style={{ ...pad, display: "flex", gap: 16 }}>
    <div className={panel} style={{ height: 160, width: 360 }}>
      <CodeEditor
        wrap fontSize={12}
        lines={[
          { ...highlight("val message = \"a long string literal that has to wrap inside this narrow panel\"", "kotlin")[0], diff: "add", marker: "added" },
          { ...highlight("return ledger.record(amount, currency, reference)", "kotlin")[0], ghost: ".also { audit(it) }" },
        ]}
      />
    </div>
    <div className={panel} style={{ height: 160, width: 340 }}>
      <CodeEditor fontSize={14} wrap showGutter={false} selection={{ from: 2, to: 2 }} language="json" code={'{\n  "currency": "EUR", "factor": 1.0842, "refreshed": "2026-09-30T02:00:00Z"\n}'} />
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div className={panel} style={{ height: 360 }}>
        <CodeEditor className="flex-1" showMinimap />
      </div>
    </div>
  </HorizonProvider>
);
