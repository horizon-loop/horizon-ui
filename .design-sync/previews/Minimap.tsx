import { CodeEditor, HorizonProvider, Minimap, highlight } from "@horizonloop/ui";

const panel = "flex overflow-hidden rounded-hz-tray bg-hz-surface shadow-hz-2";
const cap = "text-hz-xs text-hz-fg-subtle";
const row = { display: "flex", gap: 24, padding: 16, paddingBottom: 24, alignItems: "flex-start" } as const;

const RATE_TABLE = `class RateTable(private val source: RateSource) {
    private val cache = ConcurrentHashMap<String, Rate>()

    fun lookup(currency: String): Rate? =
        cache[currency] ?: source.fetch(currency)?.also { cache[currency] = it }

    fun refresh(at: Instant) {
        cache.clear()
        source.all(at).forEach { cache[it.currency] = it }
    }

    fun factorFor(currency: String, date: LocalDate): Double {
        val rate = lookup(currency) ?: throw MissingRateException(currency)
        return rate.factorOn(date)
    }
}`;

export const Viewports = () => (
  <div style={row}>
    <div className="flex flex-col gap-2"><span className={cap}>Top (lines 1-12)</span><div className={panel} style={{ height: 110 }}><Minimap /></div></div>
    <div className="flex flex-col gap-2"><span className={cap}>Middle (lines 7-14)</span><div className={panel} style={{ height: 110 }}><Minimap viewport={{ from: 7, to: 14 }} /></div></div>
    <div className="flex flex-col gap-2"><span className={cap}>RateTable.kt (lines 4-10)</span><div className={panel} style={{ height: 110 }}><Minimap lines={highlight(RATE_TABLE, "kotlin")} viewport={{ from: 4, to: 10 }} /></div></div>
  </div>
);

export const BesideEditor = () => (
  <div style={{ padding: 16, paddingBottom: 24 }}>
    <div className="mb-2 text-hz-xs text-hz-fg-subtle">Inside CodeEditor (showMinimap)</div>
    <div className="flex flex-col overflow-hidden rounded-hz-tray bg-hz-surface shadow-hz-2" style={{ height: 300, maxWidth: 640 }}>
      <CodeEditor className="flex-1" showMinimap fontSize={12} />
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...row, paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div className={panel} style={{ height: 110 }}><Minimap /></div>
      <div className={panel} style={{ height: 110 }}><Minimap lines={highlight(RATE_TABLE, "kotlin")} viewport={{ from: 4, to: 10 }} /></div>
    </div>
  </HorizonProvider>
);
