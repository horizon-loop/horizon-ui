# HorizonUI conventions

HorizonUI is a React design system for desktop tooling and AI-assisted developer apps (IDE shells, agent panels, consoles). Build screens from its components; style your own layout glue with its `hz` Tailwind utilities.

## Setup

Wrap the whole app in `HorizonProvider`. It sets the theme (`theme="light" | "dark"`), `density` (`"comfortable" | "compact"`) and `reducedMotion` on its subtree. Menus, popovers, dialogs and toasts portal out of the tree and re-apply the nearest provider's theme, so without a provider a dark screen gets light overlays. `AppFrame` documents that it needs the provider.

```jsx
<HorizonProvider theme="dark" density="comfortable">
  <App />
</HorizonProvider>
```

Paint the page with the canvas token (`bg-hz-canvas`); panels sit on `bg-hz-panel`, cards on `bg-hz-surface`. A nested `HorizonProvider theme="light"` re-themes one subtree. `reducedMotion` freezes every animation.

## Demo rule

Every component renders realistic demo content when given zero props. Passing any data prop (items, rows, messages, steps, `defaultValue`, `defaultSelected`…) switches the demo off and renders only what you pass, so unset parts come out empty. Once you pass data, pass all of it.

## Styling vocabulary

Only classes in the shipped stylesheet exist; arbitrary values like `w-[440px]` compile to nothing, so use inline `style` for one-off sizes.

| Family | Classes |
|---|---|
| Surfaces | `bg-hz-canvas` `bg-hz-panel` `bg-hz-surface` `bg-hz-raised` `bg-hz-inset` `bg-hz-field` `bg-hz-hover` `bg-hz-selected` |
| Text | `text-hz-fg` `text-hz-fg-muted` `text-hz-fg-subtle` `text-hz-fg-disabled`; status `text-hz-{success,warning,danger,info,accent}-fg` |
| Lines | `border-hz-line` `border-hz-line-strong` `border-hz-line-soft`; `hz-hairline-{t,b,l,r}` |
| Status tints | `bg-hz-{success,warning,danger,info,accent}-tint` |
| Type | `text-hz-{xs,sm,base,md,lg,xl,2xl}` `font-hz-sans` `font-hz-mono` `hz-tabular` |
| Radius | `rounded-hz-{chip,control,field,key,card,tray,window}` |
| Elevation | `shadow-hz-1` (card) `shadow-hz-2` (raised) `shadow-hz-3` (popover) `shadow-hz-4` (dialog) |
| Tactile | `hz-tray` (recessed strip) holding `hz-key` keycaps; `hz-well` (inset field) |
| Motion | `hz-transition` `hz-animate-fade-in` `hz-animate-pop-in` `hz-animate-slide-up` `hz-animate-skeleton` |
| Layout | standard Tailwind `flex` `grid` `gap-*` `p-*` `items-*` `justify-*` `w-full` `min-h-0` `truncate` |

Raw tokens are CSS variables: `var(--color-hz-*)`, `var(--radius-hz-*)`, `var(--font-hz-mono)`.

## AI accent

The violet-to-amber AI gradient (`bg-hz-ai`, `text-hz-ai`, `hz-ai-shimmer`, Button `variant="ai"`, Key `tone="ai"`) is reserved for live agent activity and actions or notifications that come from or invoke the AI. Never use it for decoration. The demo agent is "Apollo" (tiers Apollo Fast / Balanced / Deep).

## Where the truth lives

Read `styles.css` and its import `_ds_bundle.css` for the full token and utility list, and each component's `<Name>.prompt.md` and `<Name>.d.ts` for props.

## Example

```jsx
<HorizonProvider theme="light">
  <div className="bg-hz-canvas p-4 flex flex-col gap-3" style={{ width: 380 }}>
    <Tray>
      <Key icon={<Icons.Sparkles />} label="Ask Apollo" tone="ai" live="ai" />
      <Key icon={<Icons.Play />} label="Run" />
      <Groove />
      <Key icon={<Icons.Stop />} label="Stop" tone="danger" />
    </Tray>
    <Card title="Deploy billing-api" description="3 of 8 regions"
      actions={<Button size="sm" variant="ghost">Details</Button>}>
      <Stack gap={2}>
        <Inline gap={2} justify="between">
          <span className="text-hz-sm text-hz-fg-muted">Branch</span>
          <span className="font-hz-mono text-hz-sm text-hz-fg">feature/rate-table</span>
        </Inline>
        <Timeline items={[
          { id: "a", title: "Build", status: "done" },
          { id: "b", title: "Deploy eu-west", status: "active" },
        ]} />
      </Stack>
    </Card>
  </div>
</HorizonProvider>
```
