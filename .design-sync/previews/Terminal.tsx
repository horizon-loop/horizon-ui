import { HorizonProvider, Terminal } from "@horizonloop/ui";

const panel = "flex flex-col overflow-hidden rounded-hz-tray bg-hz-surface shadow-hz-2";
const pad = { padding: 16, paddingBottom: 24 } as const;

export const SessionsAndInput = () => (
  <div style={pad}>
    <div className={panel} style={{ height: 300 }}><Terminal className="flex-1" tabs={["Local", "Tests"]} input /></div>
  </div>
);

export const AnsiOutput = () => (
  <div style={pad}>
    <div className={panel} style={{ height: 170 }}>
      <Terminal className="flex-1" ansi={"\u001b[1;32mPASS\u001b[0m InvoiceServiceTest\n\u001b[1;31mFAIL\u001b[0m RateTableTest \u001b[2m(12 ms)\u001b[0m\n\u001b[33mwarn\u001b[0m 1 test skipped\n\u001b[94minfo\u001b[0m watching for changes\n\u001b[90mlast run 10:42:07\u001b[0m"} />
    </div>
  </div>
);

export const FocusedInput = () => (
  <div style={pad}>
    <div className={panel} style={{ height: 200 }}>
      <Terminal
        className="flex-1" input state="focused" cwd="~/kotlin-service"
        lines={[
          { text: "./build test --only RateTableTest", prompt: true },
          { text: "Compiling 6 sources", tone: "muted" },
          { text: "✓ RateTableTest › caches lookups  (8 ms)", tone: "success" },
          { text: "✓ RateTableTest › refresh clears the cache  (11 ms)", tone: "success" },
          { text: "2 checks · 2 ok", tone: "info" },
        ]}
      />
    </div>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, paddingBottom: 32, background: "var(--color-hz-canvas)" }}>
      <div className={panel} style={{ height: 300 }}><Terminal className="flex-1" tabs={["Local", "Tests"]} input /></div>
    </div>
  </HorizonProvider>
);
