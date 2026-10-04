import { FileDrop, HorizonProvider } from "@horizonloop/ui";

const col = { display: "flex", flexDirection: "column", gap: 12, padding: 16, width: 420 } as const;

export const Default = () => (
  <div style={col}>
    <FileDrop title="Drop files to add context" hint="or click to browse · up to 20 MB" />
  </div>
);

export const Interaction = () => (
  <div style={col}>
    <FileDrop status="dragging" title="Release to add files" hint="PDF, Markdown or source files" />
    <FileDrop disabled title="Uploads are paused" hint="Workspace storage is read-only" />
  </div>
);

export const Progress = () => (
  <div style={col}>
    <FileDrop status="uploading" progress={62} title="Uploading spec.pdf" hint="62% of 4.1 MB" />
    <FileDrop status="done" title="spec.pdf added" hint="Ready for Apollo to read" />
    <FileDrop status="error" title="Could not upload spec.pdf" hint="File is over 20 MB" />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...col, background: "var(--color-hz-canvas)" }}>
      <FileDrop title="Drop files to add context" hint="or click to browse · up to 20 MB" />
      <FileDrop status="uploading" progress={62} title="Uploading spec.pdf" hint="62% of 4.1 MB" />
      <FileDrop status="error" title="Could not upload spec.pdf" hint="File is over 20 MB" />
    </div>
  </HorizonProvider>
);
