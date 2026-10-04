import { Button, EmptyState, HorizonProvider, Icons } from "@horizonloop/ui";

const pad = { padding: 16 } as const;

export const Default = () => (
  <div style={pad}>
    <EmptyState />
  </div>
);

export const NoResults = () => (
  <div style={pad}>
    <EmptyState size="sm" icon={<Icons.Search />} title="No results" description="Try a different search term." actions={null} />
  </div>
);

export const WithActions = () => (
  <div style={pad}>
    <EmptyState
      icon={<Icons.Bot />}
      title="No agent runs yet"
      description="Start a run to have Apollo work on a task in this repository."
      actions={
        <>
          <Button variant="ai" leading={<Icons.Sparkles />}>New run</Button>
          <Button variant="ghost">Read the guide</Button>
        </>
      }
    />
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={{ ...pad, background: "var(--color-hz-canvas)" }}>
      <EmptyState />
    </div>
  </HorizonProvider>
);
