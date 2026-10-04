import { Avatar, Badge, HorizonProvider, HoverCard, ResourceChip } from "@horizonloop/ui";

const stage = { padding: 24, minHeight: 420, background: "var(--color-hz-canvas)" } as const;

export const Default = () => (
  <div style={stage}>
    <HoverCard defaultOpen />
  </div>
);

export const PersonCard = () => (
  <div style={stage}>
    <HoverCard defaultOpen side="right" trigger={<ResourceChip name="Ada Lovelace" onClick={() => {}} />}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Avatar name="Ada Lovelace" size={32} status="online" />
          <div>
            <div className="text-hz-base font-medium text-hz-fg">Ada Lovelace</div>
            <div className="text-hz-xs text-hz-fg-subtle">Billing platform · owner of RateTable</div>
          </div>
        </div>
        <span className="text-hz-sm text-hz-fg-muted">Reviewed 14 changes in billing-service this week.</span>
        <div><Badge>Reviewer</Badge></div>
      </div>
    </HoverCard>
  </div>
);

export const DarkTheme = () => (
  <HorizonProvider theme="dark">
    <div style={stage}>
      <HoverCard defaultOpen />
    </div>
  </HorizonProvider>
);
