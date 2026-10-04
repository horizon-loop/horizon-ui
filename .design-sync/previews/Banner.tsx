import { Banner, Button, HorizonProvider } from "@horizonloop/ui";

const pad = { padding: 16, display: "flex", flexDirection: "column", gap: 12 } as const;

export const Default = () => (
  <div style={pad}>
    <Banner />
  </div>
);

export const Tones = () => (
  <div style={pad}>
    <div className="overflow-hidden rounded-hz-card" style={{ display: "flex", flexDirection: "column" }}>
      <Banner tone="info" title="Sync paused">Updating project dependencies. Some features are limited.</Banner>
      <Banner tone="warning" title="Low disk space">Less than 2 GB left on this volume.</Banner>
      <Banner tone="danger" title="Connection lost">Retrying in 10 seconds.</Banner>
      <Banner tone="success" title="Indexed">All 4,120 files are ready.</Banner>
      <Banner tone="ai" title="Apollo">Suggestions are available for InvoiceService.kt.</Banner>
    </div>
  </div>
);

export const WithAction = () => (
  <div style={pad}>
    <Banner tone="warning" title="Low disk space" action={<Button size="sm" variant="ghost">Manage</Button>}>
      Less than 2 GB left on this volume.
    </Banner>
    <Banner tone="accent" title="Update available" action={<Button size="sm" variant="secondary">Restart</Button>}>
      Version 2.4 is ready to install.
    </Banner>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <div className="overflow-hidden rounded-hz-card" style={{ display: "flex", flexDirection: "column" }}>
        <Banner tone="info" title="Sync paused">Updating project dependencies. Some features are limited.</Banner>
        <Banner tone="warning" title="Low disk space" action={<Button size="sm" variant="ghost">Manage</Button>}>Less than 2 GB left on this volume.</Banner>
        <Banner tone="danger" title="Connection lost">Retrying in 10 seconds.</Banner>
        <Banner tone="ai" title="Apollo">Suggestions are available for InvoiceService.kt.</Banner>
      </div>
    </div>
  </HorizonProvider>
);
