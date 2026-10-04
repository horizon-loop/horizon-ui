import { FileIcon, HorizonProvider } from "@horizonloop/ui";

const grid = { display: "grid", gap: 4, gridTemplateColumns: "repeat(6, 88px)", padding: 16 } as const;

const Cell = ({ kind }: { kind: string }) => (
  <div className="flex flex-col items-center gap-2 py-2 min-w-0">
    <div className="h-6 flex items-center text-hz-fg-muted"><FileIcon kind={kind} size={18} /></div>
    <div className="font-hz-mono text-hz-xs text-hz-fg-subtle truncate max-w-full">{kind}</div>
  </div>
);

const FOLDERS = ["folder", "folder-open", "module", "source-folder", "test-folder", "resources"];
const LANGS = ["kotlin", "java", "go", "rust", "python", "swift", "ts", "tsx", "js", "jsx", "html", "css"];
const DATA = ["json", "yaml", "toml", "xml", "sql", "md", "shell", "docker", "git", "lock", "image", "env", "config", "file"];

export const Folders = () => <div style={grid}>{FOLDERS.map((k) => <Cell key={k} kind={k} />)}</div>;
export const Languages = () => <div style={grid}>{LANGS.map((k) => <Cell key={k} kind={k} />)}</div>;
export const DataAndConfig = () => <div style={grid}>{DATA.map((k) => <Cell key={k} kind={k} />)}</div>;

export const InFileList = () => (
  <div style={{ padding: 16, width: 280 }}>
    {([
      ["folder-open", "billing", 0],
      ["kotlin", "InvoiceService.kt", 1],
      ["kotlin", "RateTable.kt", 1],
      ["test-folder", "test", 0],
      ["yaml", "service.yaml", 0],
      ["md", "README.md", 0],
    ] as const).map(([k, name, depth]) => (
      <div key={name} className="flex items-center gap-2 py-0.5 text-hz-sm text-hz-fg" style={{ paddingLeft: depth * 16 }}>
        <FileIcon kind={k} size={16} />
        <span>{name}</span>
      </div>
    ))}
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ background: "var(--color-hz-canvas)" }}>
      <div style={grid}>{[...FOLDERS.slice(0, 3), "kotlin", "ts", "go", "json", "yaml", "md", "docker", "git", "image"].map((k) => <Cell key={k} kind={k} />)}</div>
    </div>
  </HorizonProvider>
);
