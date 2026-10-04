import { Banner, Button, ConfirmPopover, EmptyState, ErrorCard, HorizonProvider, Icons, InlineAlert, Inline, Loader, ProgressBar, ProgressRing, ProgressSteps, Skeleton, Stack, Toaster, toast } from "@horizonloop/ui";
import { LocalToaster } from "../LocalToaster";
import { useState } from "react";
import type { Tone } from "@horizonloop/ui";
import { Specimen } from "../Section";
import type { SectionDef } from "./registry";

const TONES: Tone[] = ["neutral", "accent", "success", "warning", "danger", "info", "ai"];
const BAR_TONES = ["ink", "accent", "success", "warning", "danger", "ai"] as const;
const VARIANTS = ["wave", "dots", "orbit", "arc"] as const;

const both = (node: React.ReactNode) => (
  <>
    <Specimen label="Light" wide>
      <HorizonProvider theme="light" className="rounded-hz-card p-4">{node}</HorizonProvider>
    </Specimen>
    <Specimen label="Dark" wide>
      <HorizonProvider theme="dark" className="rounded-hz-card p-4">{node}</HorizonProvider>
    </Specimen>
  </>
);

function ToastDemo({ live }: { live?: boolean }) {
  return (
    <Stack gap={4}>
      <Toaster demo />
      {live && <LocalToaster />}
      <Inline gap={2} wrap>
        <Button onClick={() => toast.success("Pushed 3 commits", { description: "main to origin/main" })}>Success</Button>
        <Button onClick={() => toast.error("Push rejected", { description: "Remote has new commits.", action: { label: "Pull", onClick: () => {} } })}>Error</Button>
        <Button variant="ai" onClick={() => toast.ai("Apollo finished the refactor", { description: "12 files changed." })}>Apollo</Button>
        <Button onClick={() => toast({ title: "Update available", description: "Restart to apply.", action: { label: "Restart", onClick: () => {} }, duration: 8000 })}>Action</Button>
        <Button onClick={() => void toast.promise(new Promise((r) => setTimeout(r, 1800)), { loading: "Pushing…", success: "Pushed", error: "Push failed" })}>Promise</Button>
      </Inline>
    </Stack>
  );
}

function Alerts() {
  return (
    <Stack gap={4}>
      <div className="overflow-hidden rounded-hz-card">
        <Stack gap={0}>
          <Banner />
          <Banner tone="warning" title="Low disk space" action={<Button size="sm" variant="ghost">Manage</Button>}>Less than 2 GB left on this volume.</Banner>
          <Banner tone="danger" title="Connection lost">Retrying in 10 seconds.</Banner>
          <Banner tone="success" title="Indexed">All 4,120 files are ready.</Banner>
          <Banner tone="ai" title="Apollo">Suggestions are available for this file.</Banner>
        </Stack>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {TONES.map((t) => <InlineAlert key={t} tone={t} title={t === "ai" ? "Apollo" : t} >{t === "ai" ? "A suggested change is ready to review." : "Short supporting message for this tone."}</InlineAlert>)}
        <InlineAlert />
      </div>
    </Stack>
  );
}

function Progress() {
  return (
    <Stack gap={6}>
      <div className="grid grid-cols-2 gap-x-8 gap-y-4">
        <ProgressBar />
        <ProgressBar indeterminate label="Resolving…" />
        {BAR_TONES.map((t) => <ProgressBar key={t} tone={t} value={20 + BAR_TONES.indexOf(t) * 15} label={t === "ai" ? "Apollo thinking…" : t} />)}
        {(["xs", "sm", "md"] as const).map((s) => <ProgressBar key={s} size={s} label={`Size ${s}`} value={45} />)}
      </div>
      <Inline gap={6} wrap>
        <ProgressRing />
        <ProgressRing size={56} stroke={5} value={35} tone="success" />
        <ProgressRing size={72} stroke={6} value={88} tone="warning" />
        <ProgressRing size={56} stroke={5} value={50} tone="ai" />
        <ProgressRing size={56} stroke={5} value={72} tone="accent" />
        <ProgressRing size={40} indeterminate />
        <ProgressRing size={56} stroke={5} value={64} tone="danger"><Icons.Error className="size-4" /></ProgressRing>
      </Inline>
      <div className="grid grid-cols-2 gap-8">
        <ProgressSteps />
        <ProgressSteps orientation="vertical" steps={[
          { id: "a", label: "Resolve dependencies", description: "42 packages", status: "done" },
          { id: "b", label: "Compile", description: "1 error", status: "error" },
          { id: "c", label: "Run tests", status: "active" },
          { id: "d", label: "Package", status: "pending" },
        ]} />
      </div>
    </Stack>
  );
}

function Loading() {
  return (
    <Stack gap={6}>
      <div className="grid grid-cols-4 gap-4">
        {VARIANTS.map((v) => <Loader key={v} variant={v} label={v} />)}
        {VARIANTS.map((v) => <Loader key={`ai-${v}`} variant={v} tone="ai" label={`Apollo ${v}`} />)}
      </div>
      <div className="grid grid-cols-2 gap-8">
        <Skeleton />
        <Inline gap={3}>
          <Skeleton width={40} height={40} radius="full" />
          <Skeleton width={160} height={14} radius="control" />
          <Skeleton width={120} height={40} radius="card" />
        </Inline>
      </div>
    </Stack>
  );
}

function Empty({ openConfirm }: { openConfirm: boolean }) {
  const [open, setOpen] = useState(openConfirm);
  return (
    <Stack gap={6}>
      <div className="grid grid-cols-2 gap-4">
        <EmptyState />
        <EmptyState size="sm" icon={<Icons.Search />} title="No results" description="Try a different search term." actions={null} />
      </div>
      <div className="grid grid-cols-2 items-start gap-4">
        <ErrorCard />
        <Stack gap={3}>
          <ErrorCard title="Sync failed" message="The remote rejected the push." stack="" onRetry={() => {}} onReport={() => {}} />
          <ConfirmPopover open={open} onOpenChange={setOpen} />
          <div className="h-32" />
        </Stack>
      </div>
    </Stack>
  );
}

export const feedbackSections: SectionDef[] = [
  { id: "feedback-toasts", group: "Feedback", title: "Toasts", render: () => (
    // One live Toaster (fixed, bottom-right) so the buttons work; the demo stacks are static.
    <>
      <Specimen label="Light" wide><HorizonProvider theme="light" className="rounded-hz-card p-4"><ToastDemo live /></HorizonProvider></Specimen>
      <Specimen label="Dark" wide><HorizonProvider theme="dark" className="rounded-hz-card p-4"><ToastDemo /></HorizonProvider></Specimen>
    </>
  ) },
  { id: "feedback-alerts", group: "Feedback", title: "Banners and alerts", render: () => both(<Alerts />) },
  { id: "feedback-progress", group: "Feedback", title: "Progress", render: () => both(<Progress />) },
  { id: "feedback-loading", group: "Feedback", title: "Loaders and skeletons", render: () => both(<Loading />) },
  { id: "feedback-empty", group: "Feedback", title: "Empty and error states", render: () => (
    // Two open popovers would dismiss each other (focus moves outside), so only the light one starts open.
    <>
      <Specimen label="Light" wide><HorizonProvider theme="light" className="rounded-hz-card p-4"><Empty openConfirm /></HorizonProvider></Specimen>
      <Specimen label="Dark" wide><HorizonProvider theme="dark" className="rounded-hz-card p-4"><Empty openConfirm={false} /></HorizonProvider></Specimen>
    </>
  ) },
];
