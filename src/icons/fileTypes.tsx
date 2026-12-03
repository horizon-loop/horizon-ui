import { Box, File, Folder, FolderOpen, Image } from "lucide-react";
import { cn } from "../lib/cn";

export type FileKind =
  | "folder" | "folder-open" | "module" | "source-folder" | "test-folder" | "resources"
  | "ts" | "tsx" | "js" | "jsx" | "json" | "css" | "html" | "md" | "kotlin" | "java" | "go" | "rust" | "python"
  | "swift" | "yaml" | "toml" | "xml" | "sql" | "shell" | "docker" | "git" | "lock" | "image" | "env" | "config" | "file";

export interface FileIconProps extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  kind?: FileKind; size?: number; className?: string; ref?: React.Ref<HTMLElement>;
}

const EXT: Record<string, FileKind> = {
  ts: "ts", mts: "ts", cts: "ts", tsx: "tsx", js: "js", mjs: "js", cjs: "js", jsx: "jsx",
  json: "json", jsonc: "json", css: "css", scss: "css", html: "html", htm: "html", md: "md", mdx: "md",
  kt: "kotlin", kts: "kotlin", java: "java", go: "go", rs: "rust", py: "python", swift: "swift",
  yaml: "yaml", yml: "yaml", toml: "toml", xml: "xml", sql: "sql", sh: "shell", bash: "shell", zsh: "shell",
  lock: "lock", png: "image", jpg: "image", jpeg: "image", gif: "image", svg: "image", webp: "image",
  env: "env", config: "config", conf: "config", cfg: "config", ini: "config",
};

/** Maps a file name to its FileKind; unknown names map to "file". */
export function fileKindFromName(filename: string): FileKind {
  const name = filename.split("/").pop() ?? filename;
  const lower = name.toLowerCase();
  if (lower === "dockerfile" || lower.startsWith("dockerfile.") || lower === "docker-compose.yml" || lower === "docker-compose.yaml") return "docker";
  if (lower === "package-lock.json" || lower === "yarn.lock" || lower === "pnpm-lock.yaml" || lower === "cargo.lock" || lower === "go.sum") return "lock";
  if (lower.startsWith(".git")) return "git";
  if (lower === ".env" || lower.startsWith(".env.")) return "env";
  const dot = lower.lastIndexOf(".");
  if (dot < 0 || dot === lower.length - 1) return "file";
  return EXT[lower.slice(dot + 1)] ?? "file";
}

const MONO: Partial<Record<FileKind, string>> = {
  ts: "TS", tsx: "TX", js: "JS", jsx: "JX", json: "{}", css: "CS", html: "<>", md: "MD", kotlin: "KT", java: "JV",
  go: "GO", rust: "RS", python: "PY", swift: "SW", yaml: "YM", toml: "TM", xml: "XM", sql: "SQ", shell: "SH",
  docker: "DK", git: "GT", lock: "LK", env: "EV", config: "CF",
};

/** Literal colour classes: bg-* for monogram badges, text-* for glyph kinds. */
const COLOR: Record<FileKind, string> = {
  folder: "text-hz-fg-subtle", "folder-open": "text-hz-fg-subtle", module: "text-hz-cat-1",
  "source-folder": "text-hz-cat-1", "test-folder": "text-hz-cat-6", resources: "text-hz-cat-5",
  ts: "bg-hz-cat-1", tsx: "bg-hz-cat-1", js: "bg-hz-cat-1", jsx: "bg-hz-cat-1",
  kotlin: "bg-hz-cat-2", swift: "bg-hz-cat-2",
  html: "bg-hz-cat-3", css: "bg-hz-cat-3",
  java: "bg-hz-cat-4", rust: "bg-hz-cat-4",
  json: "bg-hz-cat-5", yaml: "bg-hz-cat-5", toml: "bg-hz-cat-5", env: "bg-hz-cat-5",
  go: "bg-hz-cat-6", python: "bg-hz-cat-6", config: "bg-hz-cat-6", shell: "bg-hz-cat-6",
  xml: "bg-hz-cat-7", sql: "bg-hz-cat-7", docker: "bg-hz-cat-7",
  md: "bg-hz-cat-8", lock: "bg-hz-cat-8", git: "bg-hz-cat-8",
  image: "text-hz-cat-3", file: "text-hz-fg-subtle",
};

const GLYPH = { folder: Folder, "folder-open": FolderOpen, "source-folder": Folder, "test-folder": Folder, resources: Folder, module: Box, image: Image, file: File } as const;

/** File/folder icon: tinted Lucide glyph for structural kinds, monogram badge for languages.
 *
 * @example
 * ```tsx
 * <>
 *   {([
 *     ["folder-open", "billing", 0],
 *     ["kotlin", "InvoiceService.kt", 1],
 *     ["kotlin", "RateTable.kt", 1],
 *     ["test-folder", "test", 0],
 *     ["yaml", "service.yaml", 0],
 *     ["md", "README.md", 0],
 *   ] as const).map(([k, name, depth]) => (
 *     <div key={name} className="flex items-center gap-2 py-0.5 text-hz-sm text-hz-fg" style={{ paddingLeft: depth * 16 }}>
 *       <FileIcon kind={k} size={16} />
 *       <span>{name}</span>
 *     </div>
 *   ))}
 * </>
 * ```
 * @see {@link https://horizonui.dev/docs/components/file-icon.md}
 */
export function FileIcon({ kind = "file", size = 16, className, ref, style, ...rest }: FileIconProps) {
  const mono = MONO[kind];
  if (mono !== undefined) {
    return (
      <span
        ref={ref as React.Ref<HTMLSpanElement>}
        aria-hidden="true"
        {...rest}
        className={cn(
          "inline-grid shrink-0 place-items-center rounded-hz-chip font-hz-sans text-[7px] leading-none font-bold tracking-[-0.02em] text-hz-fg-on-accent shadow-hz-hi",
          COLOR[kind], className,
        )}
        style={{ width: 15, height: 15, ...style }}
      >
        {mono}
      </span>
    );
  }
  const Glyph = GLYPH[kind as keyof typeof GLYPH];
  return <Glyph ref={ref as React.Ref<SVGSVGElement>} aria-hidden="true" focusable="false" size={size} strokeWidth={1.6} style={style} {...(rest as object)} className={cn("shrink-0", COLOR[kind], className)} />;
}
