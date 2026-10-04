import { useState } from "react";
import type { ReactNode } from "react";
import { Avatar, Accordion, ActionBar, Breadcrumbs, Collapsible, HorizonProvider, Icons, Pagination, Sidebar, Stack, Stepper, TabPanel, Tabs } from "@horizonloop/ui";
import { ACCORDION_ITEMS, SIDEBAR_SECTIONS, STEPS, TAB_ITEMS } from "../demo";
import { SINGLE, Specimen } from "../Section";
import type { SectionDef } from "./registry";

const both = (node: (theme: "light" | "dark") => ReactNode) => (
  <>
    {(["light", "dark"] as const).map((theme) => (
      <Specimen key={theme} label={theme === "light" ? "Light" : "Dark"} wide>
        <HorizonProvider theme={theme} className="rounded-hz-card p-4">{node(theme)}</HorizonProvider>
      </Specimen>
    ))}
  </>
);

/** Contains position:fixed children (the transform makes it their containing block). */
function Stage({ height, children }: { height: number; children: ReactNode }) {
  return <div className="relative overflow-hidden rounded-hz-card bg-hz-canvas" style={{ height, transform: "translateZ(0)" }}>{children}</div>;
}

function TabsDemo() {
  const [tab, setTab] = useState("changes");
  return (
    <Stack gap={6}>
      <div className="grid grid-cols-2 gap-8">
        <Tabs aria-label="Pill tabs" items={TAB_ITEMS} defaultValue="changes">
          <TabPanel value="overview">Overview of the current run.</TabPanel>
          <TabPanel value="changes">12 files changed across 3 modules.</TabPanel>
          <TabPanel value="checks">All checks passed.</TabPanel>
          <TabPanel value="files">48 files in the working tree.</TabPanel>
        </Tabs>
        <Tabs aria-label="Underline tabs" items={TAB_ITEMS} variant="underline" value={tab} onValueChange={setTab}>
          <TabPanel value="overview">Overview of the current run.</TabPanel>
          <TabPanel value="changes">12 files changed across 3 modules.</TabPanel>
          <TabPanel value="checks">All checks passed.</TabPanel>
          <TabPanel value="files">48 files in the working tree.</TabPanel>
        </Tabs>
      </div>
      <div className="grid grid-cols-2 gap-8">
        <Tabs aria-label="Small pill tabs" items={TAB_ITEMS} size="sm" defaultValue="overview" />
        <Tabs aria-label="Small underline tabs" items={TAB_ITEMS} size="sm" variant="underline" defaultValue="checks" />
      </div>
      <div className="grid grid-cols-2 gap-8">
        <Tabs
          aria-label="Editor tabs"
          variant="underline"
          defaultValue="invoice"
          items={[
            { value: "invoice", label: "InvoiceService.kt", icon: <Icons.FileCode />, closable: true },
            { value: "rates", label: "RateTable.kt", icon: <Icons.FileCode />, closable: true },
            { value: "build", label: "build.config", icon: <Icons.File />, disabled: true },
          ]}
        />
        <Tabs
          aria-label="Icon tabs"
          defaultValue="runs"
          items={[
            { value: "agents", label: "Agents", icon: <Icons.Bot /> },
            { value: "runs", label: "Runs", icon: <Icons.Play />, count: 4 },
            { value: "evals", label: "Evals", icon: <Icons.Test /> },
          ]}
        />
      </div>
    </Stack>
  );
}

function AccordionDemo() {
  return (
    <div className="grid grid-cols-2 items-start gap-8">
      <Stack gap={6}>
        <Accordion />
        <Collapsible defaultOpen meta="3 options" />
        <Collapsible title="Environment variables" />
      </Stack>
      <Stack gap={6}>
        <Accordion items={ACCORDION_ITEMS} variant="card" type="single" defaultValue={["shortcuts"]} />
      </Stack>
    </div>
  );
}

const SB_HEADER = <span className="flex items-center gap-2 text-hz-base font-medium text-hz-fg"><span aria-hidden="true" className="grid size-6 place-items-center rounded-hz-chip bg-hz-ink-fill text-hz-xs font-semibold text-hz-on-ink">H</span>Horizon Loop</span>;
const SB_HEADER_RAIL = <span aria-label="Horizon Loop" className="grid size-6 place-items-center rounded-hz-chip bg-hz-ink-fill text-hz-xs font-semibold text-hz-on-ink">H</span>;
const SB_FOOTER_RAIL = <Avatar name="Ada Lovelace" size={24} status="online" />;
const SB_FOOTER = <span className="flex items-center gap-2"><Avatar name="Ada Lovelace" size={24} status="online" /><span className="text-hz-base text-hz-fg">Ada Lovelace</span></span>;

function SidebarDemo() {
  const frame = "flex overflow-hidden rounded-hz-card bg-hz-canvas";
  return (
    <div className="flex items-start gap-6">
      <div className={frame} style={{ height: 560 }}><Sidebar sections={SIDEBAR_SECTIONS} header={SB_HEADER} footer={SB_FOOTER} defaultValue="runs" /></div>
      <div className={frame} style={{ height: 560 }}>
        <Sidebar
          header={SB_HEADER} footer={SB_FOOTER}
          defaultValue="kotlin-service"
          sections={[{ id: "p", title: "Projects", items: [
            { id: "projects", label: "Projects", icon: <Icons.Folder />, defaultOpen: true, children: [
              { id: "kotlin-service", label: "kotlin-service" },
              { id: "web-console", label: "web-console" },
            ] },
            { id: "settings", label: "Settings", icon: <Icons.Settings />, badge: "2" },
          ] }]}
        />
      </div>
      <div className={frame} style={{ height: 560 }}><Sidebar sections={SIDEBAR_SECTIONS} header={SB_HEADER_RAIL} footer={SB_FOOTER_RAIL} collapsed defaultValue="runs" /></div>
    </div>
  );
}

function MiscDemo({ theme }: { theme: "light" | "dark" }) {
  const [step, setStep] = useState(1);
  return (
    <Stack gap={8}>
      <Stack gap={3}>
        <Breadcrumbs />
        <Breadcrumbs maxItems={10} />
        {/* The overflow menu is modal, so it is held open only for screenshots, and then only in the light specimen (two would dismiss each other). */}
        <div style={{ paddingBottom: SINGLE ? 190 : undefined }}><Breadcrumbs maxItems={3} defaultOverflowOpen={SINGLE && theme === "light"} /></div>
      </Stack>
      <Stack gap={3}>
        <Pagination />
        <Pagination page={1} pageCount={20} />
        <Pagination page={10} pageCount={20} />
        <Pagination page={20} pageCount={20} />
      </Stack>
      <Stepper steps={STEPS} current={step} onCurrentChange={setStep} className="max-w-2xl" />
      <Stack gap={4}>
        <div style={{ width: 520 }}><ActionBar /></div>
        <Stage height={150}>
          <div className="p-4 text-hz-sm text-hz-fg-muted">Floating: fixed to the bottom centre of the viewport, here of this box.</div>
          <ActionBar floating />
        </Stage>
      </Stack>
    </Stack>
  );
}

export const navSections: SectionDef[] = [
  { id: "nav-tabs", group: "Navigation", title: "Tabs", render: () => both(() => <TabsDemo />) },
  { id: "nav-accordion", group: "Navigation", title: "Accordion and collapsible", render: () => both(() => <AccordionDemo />) },
  { id: "nav-sidebar", group: "Navigation", title: "Sidebar", render: () => both(() => <SidebarDemo />) },
  { id: "nav-misc", group: "Navigation", title: "Breadcrumbs, pagination, stepper, action bar", render: () => both((t) => <MiscDemo theme={t} />) },
];
