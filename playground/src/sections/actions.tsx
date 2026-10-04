import { Button, ButtonGroup, HorizonProvider, IconButton, Icons, Inline, Key, Kbd, Link, SegmentedControl, Spinner, SplitButton, Stack, ToggleButton, Toolbar, ToolbarSearch, ToolbarSeparator } from "@horizonloop/ui";
import type { ButtonVariant } from "@horizonloop/ui";
import { Specimen } from "../Section";
import type { SectionDef } from "./registry";

const VARIANTS: ButtonVariant[] = ["primary", "accent", "secondary", "soft", "ghost", "danger", "ai"];
const LABEL: Record<ButtonVariant, string> = {
  primary: "Run tests", accent: "Accept", secondary: "Cancel", soft: "Skip", ghost: "Search", danger: "Delete", ai: "Ask Apollo",
};
const STATES = ["default", "hover", "pressed", "focused", "disabled", "loading"] as const;

function VariantRow() {
  return (
    <Inline gap={3} wrap>
      {VARIANTS.map((v) => (
        <Button key={v} variant={v} leading={v === "ai" ? <Icons.Sparkles /> : undefined}>{LABEL[v]}</Button>
      ))}
    </Inline>
  );
}

function Sizes() {
  return (
    <Stack gap={3}>
      {VARIANTS.map((v) => (
        <Inline key={v} gap={3} wrap>
          <Button variant={v} size="sm">{LABEL[v]}</Button>
          <Button variant={v} size="md">{LABEL[v]}</Button>
          <Button variant={v} size="lg">{LABEL[v]}</Button>
        </Inline>
      ))}
    </Stack>
  );
}

function States() {
  return (
    <Stack gap={3}>
      {VARIANTS.map((v) => (
        <Inline key={v} gap={3} wrap>
          {STATES.map((s) => (
            <Button
              key={s}
              variant={v}
              state={s === "hover" || s === "pressed" || s === "focused" ? s : undefined}
              disabled={s === "disabled"}
              loading={s === "loading"}
            >
              {s === "loading" ? "Deploying" : s}
            </Button>
          ))}
        </Inline>
      ))}
    </Stack>
  );
}

function WithIcons() {
  return (
    <Inline gap={3} wrap>
      <Button variant="primary" leading={<Icons.Play />}>Run</Button>
      <Button variant="secondary" leading={<Icons.Plus />}>New file</Button>
      <Button variant="ghost" trailing={<Kbd keys={["⌘", "K"]} />}>Search</Button>
      <Button variant="accent" trailing={<Icons.ArrowRight />}>Continue</Button>
      <Button variant="secondary" fullWidth>Full width</Button>
    </Inline>
  );
}

function IconButtons() {
  return (
    <Stack gap={3}>
      <Inline gap={3} wrap>
        <IconButton icon={<Icons.Settings />} label="Settings" />
        <IconButton label="Filter" icon={<Icons.Filter />} selected />
        <IconButton label="Run" icon={<Icons.Play />} variant="secondary" />
        <IconButton label="Filter" icon={<Icons.Filter />} variant="secondary" selected />
        <IconButton label="Ask Apollo" icon={<Icons.Sparkles />} variant="ai" />
        <IconButton icon={<Icons.Settings />} label="Loading" loading />
      </Inline>
      <Inline gap={3} wrap>
        <IconButton icon={<Icons.Settings />} size="sm" label="Settings" />
        <IconButton icon={<Icons.Settings />} size="md" label="Settings" variant="secondary" />
        <IconButton icon={<Icons.Settings />} size="lg" label="Settings" variant="secondary" />
        <IconButton icon={<Icons.Settings />} label="Hover" state="hover" variant="secondary" />
        <IconButton icon={<Icons.Settings />} label="Pressed" state="pressed" variant="secondary" />
        <IconButton icon={<Icons.Settings />} label="Focused" state="focused" />
        <IconButton icon={<Icons.Settings />} label="Disabled" disabled />
      </Inline>
    </Stack>
  );
}

function Spinners() {
  return (
    <Inline gap={4}>
      <Spinner />
      <Spinner size={20} tone="accent" />
      <Spinner size={24} tone="ai" />
    </Inline>
  );
}

function Dark() {
  return (
    <HorizonProvider theme="dark" className="rounded-hz-card p-4">
      <Stack gap={4}>
        <VariantRow />
        <Inline gap={3} wrap>
          {STATES.map((s) => (
            <Button
              key={s}
              variant="secondary"
              state={s === "hover" || s === "pressed" || s === "focused" ? s : undefined}
              disabled={s === "disabled"}
              loading={s === "loading"}
            >
              {s}
            </Button>
          ))}
        </Inline>
        <Inline gap={3} wrap>
          <IconButton icon={<Icons.Settings />} label="Settings" />
          <IconButton label="Filter" icon={<Icons.Filter />} selected />
          <IconButton label="Run" icon={<Icons.Play />} variant="secondary" />
          <IconButton label="Ask Apollo" icon={<Icons.Sparkles />} variant="ai" />
        </Inline>
      </Stack>
    </HorizonProvider>
  );
}

function Buttons() {
  return (
    <>
      <Specimen label="Variants" wide><VariantRow /></Specimen>
      <Specimen label="Sizes (sm, md, lg)"><Sizes /></Specimen>
      <Specimen label="States (default, hover, pressed, focused, disabled, loading)"><States /></Specimen>
      <Specimen label="Leading and trailing"><WithIcons /></Specimen>
      <Specimen label="IconButton"><IconButtons /></Specimen>
      <Specimen label="Spinner"><Spinners /></Specimen>
      <Specimen label="Dark" wide><Dark /></Specimen>
    </>
  );
}

function SplitRow() {
  return (
    <Stack gap={4}>
      <Inline gap={3} wrap>
        <SplitButton />
        <SplitButton variant="secondary" />
        <SplitButton size="sm" />
        <SplitButton size="lg" variant="secondary" />
        <SplitButton disabled />
      </Inline>
      <Inline gap={3} wrap>
        <SplitButton state="hover" />
        <SplitButton state="pressed" variant="secondary" />
      </Inline>
      <Inline gap={4} wrap>
        <ButtonGroup attached>
          <Button>Day</Button>
          <Button>Week</Button>
          <Button>Month</Button>
        </ButtonGroup>
        <ButtonGroup>
          <Button variant="ghost">Cancel</Button>
          <Button variant="primary">Save</Button>
        </ButtonGroup>
        <ToggleButton>Wrap</ToggleButton>
        <ToggleButton defaultPressed>Match case</ToggleButton>
        <Link href="#">Open documentation</Link>
        <Link href="https://example.com" external>Release notes</Link>
        <Link href="#" muted>Skip for now</Link>
      </Inline>
    </Stack>
  );
}

function Split() {
  return (
    <>
      <Specimen label="SplitButton, ButtonGroup, ToggleButton, Link" wide><SplitRow /></Specimen>
      <Specimen label="Dark" wide>
        <HorizonProvider theme="dark" className="rounded-hz-card p-4"><SplitRow /></HorizonProvider>
      </Specimen>
    </>
  );
}

const SEG_ICONS = [
  { value: "code", label: "Code", icon: <Icons.FileCode /> },
  { value: "split", label: "Split", icon: <Icons.PanelRight /> },
  { value: "preview", label: "Preview", icon: <Icons.Image /> },
];

const SEG_OPTIONS = [{ value: "code", label: "Code" }, { value: "split", label: "Split" }, { value: "preview", label: "Preview" }];

function SegmentedRow() {
  return (
    <Stack gap={3}>
      <Inline gap={4} wrap>
        <SegmentedControl options={SEG_OPTIONS} defaultValue="split" aria-label="View" />
        <SegmentedControl options={SEG_OPTIONS} size="sm" defaultValue="code" aria-label="View small" />
        <SegmentedControl options={SEG_OPTIONS} size="lg" defaultValue="preview" aria-label="View large" />
      </Inline>
      <Inline gap={4} wrap>
        <SegmentedControl options={SEG_ICONS} defaultValue="code" aria-label="With icons" />
        <SegmentedControl disabled aria-label="Disabled" />
      </Inline>
      <Inline gap={4} wrap>
        <SegmentedControl state="hover" aria-label="Hover" />
        <SegmentedControl state="pressed" aria-label="Pressed" />
        <SegmentedControl state="focused" aria-label="Focused" />
      </Inline>
    </Stack>
  );
}

function Segmented() {
  return (
    <>
      <Specimen label="SegmentedControl (sm, md, lg, icons, disabled)" wide><SegmentedRow /></Specimen>
      <Specimen label="Dark" wide>
        <HorizonProvider theme="dark" className="rounded-hz-card p-4"><SegmentedRow /></HorizonProvider>
      </Specimen>
    </>
  );
}

function AiTray() {
  return (
    <Toolbar aria-label="Run controls" className="gap-1.5">
      <Key label="Ask Apollo" icon={<Icons.Sparkles />} tone="ai" live="ai" defaultPressed />
      <Key label="Run" icon={<Icons.Play />} />
      <Key label="Debug" icon={<Icons.Debug />} />
      <Key label="Stop" icon={<Icons.Stop />} tone="danger" />
    </Toolbar>
  );
}

function ToolbarRow() {
  return (
    <Stack gap={4}>
      <Toolbar aria-label="Canvas tools" />
      <AiTray />
      <Inline gap={4} wrap>
        <Toolbar size="sm" aria-label="Compact">
          <Key icon={<Icons.Pointer />} label="Select" />
          <Key label="Text" icon={<Icons.Type />} shape="round" />
          <ToolbarSeparator />
          <Key label="Zoom in" icon={<Icons.ZoomIn />} state="hover" />
          <Key label="Zoom out" icon={<Icons.ZoomOut />} state="pressed" />
          <Key label="Focused" icon={<Icons.Scan />} state="focused" />
          <Key label="Disabled" icon={<Icons.Grid />} disabled />
          <ToolbarSearch width={160} />
        </Toolbar>
      </Inline>
    </Stack>
  );
}

function ToolbarSection() {
  return (
    <>
      <Specimen label="Tactile toolbar" wide><ToolbarRow /></Specimen>
      <Specimen label="Dark" wide>
        <HorizonProvider theme="dark" className="rounded-hz-card p-4"><ToolbarRow /></HorizonProvider>
      </Specimen>
    </>
  );
}

export const actionsSections: SectionDef[] = [
  { id: "actions-button", group: "Actions", title: "Button", render: () => <Buttons /> },
  { id: "actions-split", group: "Actions", title: "Split, group, toggle, link", render: () => <Split /> },
  { id: "actions-segmented", group: "Actions", title: "SegmentedControl", render: () => <Segmented /> },
  { id: "actions-toolbar", group: "Actions", title: "Toolbar and Key", render: () => <ToolbarSection /> },
];
