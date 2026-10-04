import { BRANCH_OPTIONS, SDK_OPTIONS } from "../demo";
import { Checkbox, ColorSwatchPicker, Combobox, FileDrop, FormField, HorizonProvider, Icons, InlineEdit, NumberField, Radio, RadioGroup, SearchField, Select, ShortcutInput, Slider, Stack, Switch, TagInput, TextArea, TextField } from "@horizonloop/ui";
import type { SelectOption, Validation } from "@horizonloop/ui";
import { SINGLE, Specimen } from "../Section";
import type { SectionDef } from "./registry";

const VALIDATIONS: Validation[] = ["none", "error", "warning", "success"];
const MESSAGE: Record<Validation, string> = {
  none: "Used as the git branch name",
  error: "A branch with this name already exists",
  warning: "Branch names are usually lowercase",
  success: "Name is available",
};

function Fields() {
  return (
    <Stack gap={4}>
      <TextField defaultValue="feature/rate-table" />
      <TextField />
      <TextField state="hover" defaultValue="hover" />
      <TextField state="focused" defaultValue="focused" />
      <TextField disabled defaultValue="disabled" />
      <TextField clearable defaultValue="clearable" />
      <TextField mono defaultValue="src/lib/cn.ts" />
      <TextField size="sm" defaultValue="small" />
      <TextField size="lg" defaultValue="large" />
    </Stack>
  );
}

function Validations() {
  return (
    <Stack gap={4}>
      {VALIDATIONS.map((v) => (
        <FormField key={v} label="Branch name" message={MESSAGE[v]} validation={v} required={v === "error"}>
          <TextField defaultValue="Feature/Rate-Table" />
        </FormField>
      ))}
      <FormField label="Branch name" hint="Shown in the sidebar" orientation="horizontal">
        <TextField defaultValue="main" />
      </FormField>
    </Stack>
  );
}

function Others() {
  return (
    <Stack gap={4}>
      <SearchField shortcut={["⌘", "K"]} />
      <SearchField defaultValue="rate table" />
      <SearchField loading defaultValue="rate" />
      <NumberField defaultValue={12} unit="px" />
      <NumberField defaultValue={4} size="sm" />
      <NumberField disabled defaultValue={8} />
      <div className="flex items-center gap-3 text-hz-sm text-hz-fg-muted">Branch <InlineEdit /></div>
      <div className="flex flex-wrap items-center gap-3 text-hz-sm text-hz-fg-muted">Shortcut <ShortcutInput /> <ShortcutInput defaultValue={[]} /></div>
    </Stack>
  );
}

function Areas() {
  return (
    <Stack gap={4}>
      <TextArea />
      <TextArea validation="error" defaultValue={"Two lines\nof text"} />
      <TextArea state="focused" mono defaultValue={"const a = 1;\nconst b = 2;"} />
    </Stack>
  );
}

function Checks() {
  return (
    <Stack gap={3}>
      <Checkbox>Optimize imports on the fly</Checkbox>
      <Checkbox defaultChecked description="Runs the formatter before every commit">Format on save</Checkbox>
      <Checkbox defaultChecked="indeterminate">Select all modules</Checkbox>
      <Checkbox state="hover">Hover</Checkbox>
      <Checkbox state="focused" defaultChecked>Focused</Checkbox>
      <Checkbox state="pressed">Pressed</Checkbox>
      <Checkbox disabled>Disabled</Checkbox>
      <Checkbox disabled defaultChecked>Disabled checked</Checkbox>
    </Stack>
  );
}

function Radios() {
  return (
    <Stack gap={4}>
      <RadioGroup aria-label="Merge strategy" />
      <RadioGroup aria-label="Layout" orientation="horizontal" defaultValue="b">
        <Radio value="a">Tabs</Radio>
        <Radio value="b">Split</Radio>
        <Radio value="c" disabled>Stacked</Radio>
      </RadioGroup>
      <RadioGroup aria-label="States" orientation="horizontal" defaultValue="a">
        <Radio value="a" state="focused">Focused</Radio>
        <Radio value="b" state="hover">Hover</Radio>
        <Radio value="c" state="pressed">Pressed</Radio>
      </RadioGroup>
      <RadioGroup aria-label="Disabled" disabled defaultValue="merge" options={[{ value: "merge", label: "Merge" }, { value: "rebase", label: "Rebase" }]} />
    </Stack>
  );
}

function Switches() {
  return (
    <Stack gap={3}>
      <Switch>Auto-save</Switch>
      <Switch defaultChecked>Power save mode</Switch>
      <Switch size="sm" defaultChecked>Compact</Switch>
      <Switch size="sm">Compact off</Switch>
      <Switch disabled>Disabled</Switch>
      <Switch disabled defaultChecked>Disabled on</Switch>
    </Stack>
  );
}

const SDKS: SelectOption[] = [
  { value: "runtime-21", label: "Runtime 21", description: "LTS", icon: <Icons.Cpu /> },
  { value: "runtime-17", label: "Runtime 17", description: "LTS", icon: <Icons.Cpu /> },
  { value: "native-image", label: "Native image", group: "Native", icon: <Icons.Zap /> },
  { value: "native-preview", label: "Native preview", group: "Native", icon: <Icons.Zap />, disabled: true },
];

const noop = () => {};

/* `open` specimens hold the menu open only in single-section mode (screenshots); elsewhere an open Select or Combobox is
 * modal and would lock the page, so they render closed and open on click. */
function Selects({ open }: { open?: boolean }) {
  const held = open && SINGLE;
  return (
    <Stack gap={4}>
      <div style={{ minHeight: held ? 230 : undefined }}>
        <Select aria-label="SDK" open={held || undefined} onOpenChange={held ? noop : undefined} options={SDKS} defaultValue="runtime-17" />
      </div>
      {!open && (
        <>
          <Select aria-label="Empty" placeholder="Choose a runtime" defaultValue="" options={SDK_OPTIONS} />
          <Select aria-label="Small" size="sm" />
          <Select aria-label="Large" size="lg" />
          <Select aria-label="Error" validation="error" />
          <Select aria-label="Disabled" disabled />
        </>
      )}
    </Stack>
  );
}

function Comboboxes({ open }: { open?: boolean }) {
  const held = open && SINGLE;
  return (
    <Stack gap={4}>
      <div style={{ minHeight: held ? 270 : undefined }}>
        <Combobox aria-label="Branch" open={held || undefined} onOpenChange={held ? noop : undefined} options={BRANCH_OPTIONS} placeholder="Checkout branch…" defaultValue={open ? "feature/rate-table" : undefined} />
      </div>
      {!open && <Combobox aria-label="Disabled branch" disabled />}
    </Stack>
  );
}

function Tags() {
  return (
    <Stack gap={4}>
      <TagInput />
      <TagInput defaultValue={[]} aria-label="Empty tags" />
      <TagInput defaultValue={["frontend", "urgent", "bug", "docs"]} max={4} aria-label="Full tags" />
    </Stack>
  );
}

function Sliders() {
  return (
    <Stack gap={6}>
      <Slider aria-label="Temperature" />
      <Slider aria-label="Range" defaultValue={[20, 80]} min={0} max={100} step={1} format={(v) => String(v)} />
      <Slider aria-label="Tone" tone="ai" defaultValue={[1.2]} />
      <Slider aria-label="Steps" defaultValue={[50]} min={0} max={100} step={25} marks={[0, 25, 50, 75, 100]} format={(v) => String(v)} />
      <div className="pt-6"><Slider aria-label="Pressed" state="pressed" /></div>
      <Slider aria-label="Disabled" disabled />
    </Stack>
  );
}

function Swatches() {
  return (
    <Stack gap={4}>
      <ColorSwatchPicker aria-label="Colour" defaultValue="cat-3" />
      <ColorSwatchPicker aria-label="Colour focused" defaultValue="cat-5" state="focused" />
      <ColorSwatchPicker aria-label="Colour disabled" defaultValue="cat-1" disabled />
    </Stack>
  );
}

function Drops() {
  return (
    <Stack gap={4}>
      <FileDrop />
      <FileDrop status="dragging" />
      <FileDrop disabled />
      <FileDrop status="uploading" progress={62} title="Uploading spec.pdf" hint="62% of 4.1 MB" />
      <FileDrop status="done" title="spec.pdf added" hint="Ready for Apollo to read" />
      <FileDrop status="error" title="Could not upload spec.pdf" hint="File is over 20 MB" />
    </Stack>
  );
}

export const inputsSections: SectionDef[] = [
  {
    id: "inputs-text",
    group: "Inputs",
    title: "Text inputs",
    render: () => (
      <>
        <Specimen label="TextField"><Fields /></Specimen>
        <Specimen label="Validation in FormField"><Validations /></Specimen>
        <Specimen label="Search, number, inline, shortcut"><Others /></Specimen>
        <Specimen label="TextArea"><Areas /></Specimen>
        <Specimen label="Dark" wide>
          <HorizonProvider theme="dark" className="rounded-hz-card p-4">
            <div style={{ display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
              <Fields />
              <Validations />
              <Others />
              <Areas />
            </div>
          </HorizonProvider>
        </Specimen>
      </>
    ),
  },
  {
    id: "inputs-choice",
    group: "Inputs",
    title: "Checkbox, radio, switch",
    render: () => (
      <>
        <Specimen label="Checkbox"><Checks /></Specimen>
        <Specimen label="RadioGroup"><Radios /></Specimen>
        <Specimen label="Switch"><Switches /></Specimen>
        <Specimen label="Dark" wide>
          <HorizonProvider theme="dark" className="rounded-hz-card p-4">
            <div style={{ display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
              <Checks />
              <Radios />
              <Switches />
            </div>
          </HorizonProvider>
        </Specimen>
      </>
    ),
  },
  {
    id: "inputs-select",
    group: "Inputs",
    title: "Select, combobox, tags",
    render: () => (
      <>
        <Specimen label={SINGLE ? "Select (open)" : "Select (click to open)"}><Selects open /></Specimen>
        <Specimen label={SINGLE ? "Combobox (open)" : "Combobox (click to open)"}><Comboboxes open /></Specimen>
        <Specimen label={SINGLE ? "Select, dark (open)" : "Select, dark"}>
          <HorizonProvider theme="dark" className="rounded-hz-card p-4"><Selects open /></HorizonProvider>
        </Specimen>
        <Specimen label={SINGLE ? "Combobox, dark (open)" : "Combobox, dark"}>
          <HorizonProvider theme="dark" className="rounded-hz-card p-4"><Comboboxes open /></HorizonProvider>
        </Specimen>
        <Specimen label="Select states"><Selects /></Specimen>
        <Specimen label="Combobox states"><Comboboxes /></Specimen>
        <Specimen label="TagInput"><Tags /></Specimen>
        <Specimen label="TagInput, dark">
          <HorizonProvider theme="dark" className="rounded-hz-card p-4"><Tags /></HorizonProvider>
        </Specimen>
      </>
    ),
  },
  {
    id: "inputs-advanced",
    group: "Inputs",
    title: "Slider, colour swatches, file drop",
    render: () => (
      <>
        <Specimen label="Slider"><Sliders /></Specimen>
        <Specimen label="ColorSwatchPicker"><Swatches /></Specimen>
        <Specimen label="FileDrop" wide><Drops /></Specimen>
        <Specimen label="Dark" wide>
          <HorizonProvider theme="dark" className="rounded-hz-card p-4">
            <div style={{ display: "grid", gap: 20, gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
              <Sliders />
              <Swatches />
              <Drops />
            </div>
          </HorizonProvider>
        </Specimen>
      </>
    ),
  },
];
