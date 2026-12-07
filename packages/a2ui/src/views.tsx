/* The HorizonUI drawing of every catalog component, shared by the A2UI renderer (a2ui.tsx) and the OpenUI library (openui.tsx).
 * A view receives its props resolved: text and numbers as values, actions as functions, child components as opaque refs it
 * renders with `child()`, and a `set<Prop>` setter for each two-way prop. Every view passes its content props explicitly, so
 * HorizonUI's demo content never shows. */
import { useMemo, useState, type ComponentType, type CSSProperties, type ReactNode } from "react";
import {
  Accordion, AgentStatus, Avatar, AvatarStack, Badge, Banner, Blueprint, Button, ButtonGroup, Card, Checkbox, CodeBlock, DataGrid, DecisionCard,
  DeltaPill, Dialog, DiffReview, Divider, EmptyState, ErrorCard, FileDrop, FormField, IconButton, Inline, InlineAlert, InsightCarousel,
  Link, Markdown, NumberField, PermissionPrompt, PlanChecklist, ProgressBar, ProgressSteps, PropertyGrid, Question, RadioGroup, ResourceChip,
  ResourceTable, ReviewFinding, SearchField, SegmentedControl, Select, Slider, Sparkline, Stack, Stat, StatusPill, Stepper, Switch, TabPanel, Tabs, Tag,
  Tray,
  TagInput, TextArea, TextField, Timeline, ToggleButton, TokenUsage, ToolRun, Tree, WorkflowGraph, fileKindFromName, highlight,
} from "@horizonloop/ui";
import type { CodeLine, DiffFile, Language, PermissionDecision, QuestionStatus, TreeNode as HzTreeNode } from "@horizonloop/ui";
import type { CatalogProps, CheckState, ChildRef, ComponentName, TreeNode } from "./catalog.gen";
import { icon } from "./icons";

export interface ViewProps<P> {
  p: P;
  /** Renders a child component ref. */
  child: (ref: ChildRef | undefined) => ReactNode;
  /** The element that should carry the component's accessible name and validation state (the renderer's accessibilityRef). */
  a11yRef?: (element: Element | null) => void;
}
export type View<P> = ComponentType<ViewProps<P>>;
export type Views = { [K in ComponentName]: View<CatalogProps[K]> };

const SAFE_URL = /^(https?:|mailto:|data:image\/)/i;
/** Only http(s), mailto and inline images reach the DOM; anything else (javascript:, file:) is dropped. */
const safeUrl = (url: string | undefined) => (url && SAFE_URL.test(url.trim()) ? url.trim() : undefined);

/** The label, failed checks and hint of an input, through FormField; the bare input when there is nothing to show. */
function Field({ label, p, children }: { label?: string; p: CheckState; children: ReactNode }) {
  const errors = p.isValid === false ? p.validationErrors ?? [] : [];
  if (!label && !errors.length) return <>{children}</>;
  return (
    <FormField label={label} validation={errors.length ? "error" : "none"} message={errors.length ? errors.join(" ") : undefined}>
      {children}
    </FormField>
  );
}

const FLEX: Record<string, CSSProperties["justifyContent"]> = {
  start: "flex-start", center: "center", end: "flex-end", spaceBetween: "space-between", spaceAround: "space-around", spaceEvenly: "space-evenly", stretch: "stretch",
};
const ALIGN: Record<string, CSSProperties["alignItems"]> = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch" };

function Flex({ dir, refs, justify, align, child, wrap }: { dir: "row" | "column"; refs?: ChildRef[]; justify?: string; align?: string; child: ViewProps<unknown>["child"]; wrap?: boolean }) {
  return (
    <div className="flex gap-3" style={{ flexDirection: dir, justifyContent: justify ? FLEX[justify] : undefined, alignItems: align ? ALIGN[align] : undefined, flexWrap: wrap ? "wrap" : undefined, minWidth: 0 }}>
      {(refs ?? []).map((r) => child(r))}
    </div>
  );
}

const MARKDOWN_HINT = /(\*\*|__|`|^#{1,6} |^\s*[-*+] |^\s*\d+\. |\[[^\]]+\]\()/m;

const IMAGE_SIZE: Record<string, CSSProperties> = {
  icon: { width: 24, height: 24 }, avatar: { width: 40, height: 40, borderRadius: "9999px" }, smallFeature: { width: 96, height: 96 },
  mediumFeature: { width: 240, maxWidth: "100%" }, largeFeature: { width: "100%" }, header: { width: "100%", height: 200 },
};

const EXT_LANGUAGE: Record<string, Language> = {
  ts: "typescript", mts: "typescript", cts: "typescript", tsx: "tsx", js: "javascript", mjs: "javascript", jsx: "javascript", kt: "kotlin", kts: "kotlin",
  go: "go", rs: "rust", py: "python", json: "json", sh: "bash", bash: "bash", zsh: "bash",
};

/** Unified diff lines ("+added", "-removed", " context") as highlighted HorizonUI code lines. */
function diffLines(lines: string[], path: string): CodeLine[] {
  const language = EXT_LANGUAGE[path.slice(path.lastIndexOf(".") + 1).toLowerCase()] ?? "plain";
  return lines.map((raw) => {
    const sign = raw[0];
    const text = sign === "+" || sign === "-" || sign === " " ? raw.slice(1) : raw;
    const line = highlight(text, language)[0] ?? { tokens: [{ text }] };
    return sign === "+" ? { ...line, diff: "add" } : sign === "-" ? { ...line, diff: "remove" } : line;
  });
}

function treeNodes(nodes: TreeNode[] | undefined): HzTreeNode[] {
  return (nodes ?? []).map((n) => ({ ...n, icon: icon(n.icon), children: n.children ? treeNodes(n.children) : undefined }));
}

function ChoicePickerView({ p }: ViewProps<CatalogProps["ChoicePicker"]>) {
  const [filter, setFilter] = useState("");
  const value = p.value ?? [];
  const multiple = p.variant === "multipleSelection";
  const options = (p.options ?? []).filter((o) => !filter || o.label.toLowerCase().includes(filter.toLowerCase()));
  const toggle = (v: string, on: boolean) => p.setValue?.(multiple ? (on ? [...value.filter((x) => x !== v), v] : value.filter((x) => x !== v)) : on ? [v] : []);
  const body =
    p.displayStyle === "chips" ? (
      <Inline gap={2} wrap>
        {options.map((o) => (
          <ToggleButton key={o.value} size="sm" pressed={value.includes(o.value)} onPressedChange={(on) => toggle(o.value, on)}>{o.label}</ToggleButton>
        ))}
      </Inline>
    ) : multiple ? (
      <Stack gap={2}>
        {options.map((o) => (
          <Checkbox key={o.value} checked={value.includes(o.value)} onCheckedChange={(on) => toggle(o.value, on === true)}>{o.label}</Checkbox>
        ))}
      </Stack>
    ) : (
      <RadioGroup options={options.map((o) => ({ value: o.value, label: o.label }))} value={value[0] ?? ""} onValueChange={(v) => toggle(v, true)} aria-label={p.label} />
    );
  return (
    <Field label={p.label} p={p}>
      <Stack gap={2}>
        {p.filterable && <SearchField value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter" size="sm" />}
        {body}
      </Stack>
    </Field>
  );
}

function ModalView({ p, child }: ViewProps<CatalogProps["Modal"]>) {
  return <Dialog trigger={<span className="inline-flex">{child(p.trigger)}</span>}>{child(p.content)}</Dialog>;
}

function DiffReviewView({ p }: ViewProps<CatalogProps["DiffReview"]>) {
  const files = p.files ?? [];
  const hz = useMemo<DiffFile[]>(
    () => files.map((f) => ({ ...f, kind: fileKindFromName(f.path), hunks: f.hunks.map((h) => ({ ...h, lines: diffLines(h.lines, f.path) })) })),
    [files],
  );
  const decideAll = (status: "accepted" | "rejected") =>
    p.setFiles?.(files.map((f) => ({ ...f, hunks: f.hunks.map((h) => (h.status && h.status !== "pending" ? h : { ...h, status })) })));
  return (
    <DiffReview
      files={hz}
      defaultView={p.view}
      onHunkDecision={(fileIndex, hunkId, decision) => {
        p.setFiles?.(files.map((f, i) => (i !== fileIndex ? f : { ...f, hunks: f.hunks.map((h) => (h.id === hunkId ? { ...h, status: decision } : h)) })));
        p.onHunkDecision?.({ fileIndex, hunkId, decision });
      }}
      onAcceptAll={p.onAcceptAll ? () => { decideAll("accepted"); p.onAcceptAll?.(); } : undefined}
      onRejectAll={p.onRejectAll ? () => { decideAll("rejected"); p.onRejectAll?.(); } : undefined}
    />
  );
}

/** A two-way prop as a view shows it: the user's change at once, until the bound value changes. A literal (unbound) value
 * never changes, so the user's change stays; a bound one takes the value the renderer wrote back. */
function useTwoWay<T>(value: T, set: ((v: T) => void) | undefined): [T, (v: T) => void] {
  const [local, setLocal] = useState<{ base: string; value: T }>();
  const base = JSON.stringify(value) ?? "";
  return [local && local.base === base ? local.value : value, (v) => { setLocal({ base, value: v }); set?.(v); }];
}

const NONE: never[] = [];

function BlueprintView({ p }: ViewProps<CatalogProps["Blueprint"]>) {
  const [flow, setFlow] = useTwoWay(p.flow ?? "", p.setFlow);
  const [step, setStep] = useTwoWay(p.step ?? 0, p.setStep);
  const [level, setLevel] = useTwoWay(p.level ?? "", p.setLevel);
  return (
    <Blueprint
      title={p.title} nodes={p.nodes ?? NONE} groups={p.groups ?? NONE} edges={p.edges ?? NONE} flows={p.flows ?? NONE} height={p.height}
      flow={flow || (p.flows?.[0]?.id ?? "")} onFlowChange={setFlow} step={step} onStepChange={setStep} level={level} onLevelChange={setLevel}
      onNodeClick={p.onNodeClick ? (nodeId) => p.onNodeClick?.({ nodeId }) : undefined}
    />
  );
}

const QUESTION_STATUS: readonly string[] = ["open", "sending", "answered"] satisfies QuestionStatus[];

function QuestionView({ p }: ViewProps<CatalogProps["Question"]>) {
  const [value, setValue] = useTwoWay(p.value ?? NONE, p.setValue);
  const [otherText, setOtherText] = useTwoWay(p.otherText ?? "", p.setOtherText);
  const [moreText, setMoreText] = useTwoWay(p.moreText ?? "", p.setMoreText);
  const [status, setStatus] = useTwoWay(QUESTION_STATUS.includes(p.status ?? "") ? (p.status as QuestionStatus) : "open", p.setStatus);
  const thread = p.thread ?? NONE;
  return (
    <Question
      title={p.title} description={p.description} options={p.options ?? NONE} multiple={p.multiple} allowOther={p.allowOther} allowMore={p.allowMore}
      value={value} onValueChange={setValue} otherText={otherText} onOtherTextChange={setOtherText}
      moreText={moreText} onMoreTextChange={setMoreText} morePlaceholder={p.morePlaceholder} submitLabel={p.submitLabel} status={status}
      thread={thread} disabled={p.disabled}
      onSubmit={() => { setStatus("answered"); p.onSubmit?.(); }}
      onReply={p.onReply ? (text) => { p.setThread?.([...thread, { author: "You", text }]); p.onReply?.({ text }); } : undefined}
    />
  );
}

function ReviewFindingView({ p }: ViewProps<CatalogProps["ReviewFinding"]>) {
  const findings = p.findings ?? NONE;
  const [active, setActive] = useTwoWay(p.active ?? "", p.setActive);
  type Item = (typeof findings)[number];
  const write = (id: string, change: (f: Item) => Item) => p.setFindings?.(findings.map((f) => (f.id === id ? change(f) : f)));
  return (
    <ReviewFinding
      findings={findings} active={active || undefined} onActiveChange={setActive} applyHint={p.applyHint} disabled={p.disabled}
      onApplyFix={(findingId) => { write(findingId, (f) => ({ ...f, status: "applying" })); p.onApplyFix?.({ findingId }); }}
      onDismiss={(findingId) => { write(findingId, (f) => ({ ...f, status: "dismissed" })); p.onDismiss?.({ findingId }); }}
      onReopen={(findingId) => { write(findingId, (f) => ({ ...f, status: "open" })); p.onReopen?.({ findingId }); }}
      onReply={(findingId, text) => { write(findingId, (f) => ({ ...f, replies: [...(f.replies ?? []), { author: "You", text }] })); p.onReply?.({ findingId, text }); }}
    />
  );
}

export const views: Views = {
  /* ------------------------------------------------ A2UI basic components */
  // Body text takes its colour from where it sits (the surface's hz-root sets text-hz-fg), so a Text that labels a
  // Button or sits in a tinted container draws in that colour instead of ink on the primary button's ink fill.
  Text: ({ p }) =>
    p.variant === "caption" ? <span className="text-hz-sm text-hz-fg-muted">{p.text}</span>
      : MARKDOWN_HINT.test(p.text ?? "") ? <Markdown source={p.text ?? ""} className="text-inherit" />
      : <span className="text-hz-md">{p.text}</span>,
  Image: ({ p }) => {
    const fit = p.fit === "scaleDown" ? "scale-down" : p.fit ?? "fill";
    const src = safeUrl(p.url);
    return src ? <img src={src} alt={p.description ?? ""} className="rounded-hz-card" style={{ objectFit: fit, display: "block", ...IMAGE_SIZE[p.variant ?? "mediumFeature"] }} /> : null;
  },
  Icon: ({ p }) => (
    <span className="inline-flex text-hz-fg">
      {typeof p.name === "object" && p.name ? (
        <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={p.name.svgPath} /></svg>
      ) : icon(p.name, 20)}
    </span>
  ),
  Video: ({ p }) => <video controls src={safeUrl(p.url)} poster={safeUrl(p.posterUrl)} className="rounded-hz-card" style={{ width: "100%", display: "block" }} />,
  AudioPlayer: ({ p }) => (
    <Stack gap={1}>
      {p.description && <span className="text-hz-sm text-hz-fg-muted">{p.description}</span>}
      <audio controls src={safeUrl(p.url)} style={{ width: "100%" }} />
    </Stack>
  ),
  // HorizonUI's Inline and Stack draw a Row or Column whenever their justify values cover it; the rest is a plain flexbox.
  Row: ({ p, child }) => {
    const justify = !p.justify || p.justify === "start" || p.justify === "center" || p.justify === "end" ? p.justify : p.justify === "spaceBetween" ? "between" : undefined;
    if (p.justify && !justify) return <Flex dir="row" refs={p.children} justify={p.justify} align={p.align ?? "center"} child={child} wrap={p.wrap} />;
    return <Inline gap={p.gap ?? 3} align={p.align ?? "center"} justify={justify} wrap={p.wrap}>{(p.children ?? []).map((r) => child(r))}</Inline>;
  },
  Column: ({ p, child }) =>
    !p.justify || p.justify === "start"
      ? <Stack gap={p.gap ?? 3} align={p.align}>{(p.children ?? []).map((r) => child(r))}</Stack>
      : <Flex dir="column" refs={p.children} justify={p.justify} align={p.align} child={child} />,
  List: ({ p, child }) => <Flex dir={p.direction === "horizontal" ? "row" : "column"} refs={p.children} align={p.align} child={child} wrap={p.direction === "horizontal"} />,
  Card: ({ p, child }) => (
    <Card
      title={p.title} description={p.description} actions={child(p.actions)} footer={child(p.footer)}
      padding={p.padding} elevation={p.elevation} interactive={p.interactive} disabled={p.disabled}
      onClick={p.onClick ? () => p.onClick?.() : undefined}
    >
      {child(p.child)}
    </Card>
  ),
  Tabs: ({ p, child }) => {
    const tabs = p.tabs ?? [];
    return (
      <Tabs items={tabs.map((t, i) => ({ value: String(i), label: t.title }))} defaultValue="0" variant={p.variant} size={p.size}>
        {tabs.map((t, i) => <TabPanel key={i} value={String(i)}>{child(t.child)}</TabPanel>)}
      </Tabs>
    );
  },
  Modal: ModalView,
  Divider: ({ p }) => <Divider orientation={p.axis} variant={p.variant} label={p.label} />,
  Button: ({ p, child, a11yRef }) => {
    const variant = p.variant === "default" ? "secondary" : p.variant === "borderless" ? "ghost" : p.variant;
    return (
      <Button
        ref={a11yRef} variant={variant} size={p.size} loading={p.loading} leading={icon(p.leading)} fullWidth={p.fullWidth}
        disabled={p.disabled || p.isValid === false} onClick={() => p.action?.()}
      >
        {p.label ?? child(p.child)}
      </Button>
    );
  },
  TextField: ({ p, a11yRef }) => {
    const common = { value: p.value ?? "", placeholder: p.placeholder, disabled: p.disabled, mono: p.mono, validation: p.isValid === false ? "error" as const : undefined };
    return (
      <Field label={p.label} p={p}>
        {p.variant === "longText" ? (
          <TextArea ref={a11yRef} {...common} onChange={(e) => p.setValue?.(e.target.value)} />
        ) : (
          <TextField
            ref={a11yRef} {...common} size={p.size} clearable={p.clearable} leading={icon(p.leading)}
            type={p.variant === "obscured" ? "password" : p.variant === "number" ? "number" : "text"}
            onChange={(e) => p.setValue?.(e.target.value)} onClear={() => p.setValue?.("")}
          />
        )}
      </Field>
    );
  },
  CheckBox: ({ p, a11yRef }) => (
    <Field p={p}>
      <Checkbox ref={a11yRef} checked={p.value ?? false} onCheckedChange={(v) => p.setValue?.(v === true)} description={p.description} disabled={p.disabled}>
        {p.label}
      </Checkbox>
    </Field>
  ),
  ChoicePicker: ChoicePickerView,
  Slider: ({ p }) => {
    const min = p.min ?? 0;
    const max = p.max ?? 100;
    const step = p.steps ? (max - min) / p.steps : max - min > 10 ? 1 : (max - min) / 100;
    return (
      <Field label={p.label} p={p}>
        <Slider
          value={[p.value ?? min]} onValueChange={([v]) => p.setValue?.(v)} min={min} max={max} step={step}
          showValue={p.showValue} marks={p.marks} tone={p.tone} disabled={p.disabled} aria-label={p.label}
        />
      </Field>
    );
  },
  DateTimeInput: ({ p, a11yRef }) => (
    <Field label={p.label} p={p}>
      <TextField
        ref={a11yRef} type={p.enableDate && p.enableTime ? "datetime-local" : p.enableTime ? "time" : "date"}
        value={p.value ?? ""} min={p.min} max={p.max} onChange={(e) => p.setValue?.(e.target.value)}
        validation={p.isValid === false ? "error" : undefined}
      />
    </Field>
  ),

  /* ------------------------------------------------ Layout */
  Tray: ({ p, child }) => <Tray padding={p.padding} radius={p.radius}>{(p.children ?? []).map((r) => child(r))}</Tray>,

  /* ------------------------------------------------ Actions */
  IconButton: ({ p, a11yRef }) => (
    <IconButton
      ref={a11yRef} icon={icon(p.icon)} label={p.label ?? ""} variant={p.variant} size={p.size} selected={p.selected}
      tooltip={p.tooltip} loading={p.loading} disabled={p.disabled} onClick={() => p.onClick?.()}
    />
  ),
  ButtonGroup: ({ p, child }) => <ButtonGroup attached={p.attached}>{(p.children ?? []).map((r) => child(r))}</ButtonGroup>,
  SegmentedControl: ({ p }) => (
    <SegmentedControl
      options={(p.options ?? []).map((o) => ({ ...o, icon: icon(o.icon) }))} value={p.value ?? ""} onValueChange={(v) => p.setValue?.(v)}
      size={p.size} disabled={p.disabled}
    />
  ),
  Link: ({ p }) => <Link href={safeUrl(p.href)} external={p.external} muted={p.muted}>{p.label}</Link>,

  /* ------------------------------------------------ Inputs */
  FormField: ({ p, child }) => (
    <FormField label={p.label} hint={p.hint} message={p.message} validation={p.validation} required={p.required} orientation={p.orientation}>
      {child(p.child)}
    </FormField>
  ),
  TextArea: ({ p, a11yRef }) => (
    <Field p={p}>
      <TextArea
        ref={a11yRef} value={p.value ?? ""} onChange={(e) => p.setValue?.(e.target.value)} placeholder={p.placeholder} autoGrow={p.autoGrow}
        minRows={p.minRows} maxRows={p.maxRows} mono={p.mono} disabled={p.disabled} validation={p.isValid === false ? "error" : undefined}
      />
    </Field>
  ),
  NumberField: ({ p, a11yRef }) => (
    <Field p={p}>
      <NumberField
        ref={a11yRef} value={p.value} onValueChange={(v) => p.setValue?.(v)} min={p.min} max={p.max} step={p.step} unit={p.unit}
        size={p.size} mono={p.mono} disabled={p.disabled} validation={p.isValid === false ? "error" : undefined}
      />
    </Field>
  ),
  RadioGroup: ({ p }) => (
    <Field p={p}>
      <RadioGroup options={p.options ?? []} value={p.value ?? ""} onValueChange={(v) => p.setValue?.(v)} orientation={p.orientation} disabled={p.disabled} />
    </Field>
  ),
  Switch: ({ p, a11yRef }) => (
    <Field p={p}>
      <Switch ref={a11yRef} checked={p.checked ?? false} onCheckedChange={(v) => p.setChecked?.(v)} size={p.size} disabled={p.disabled}>{p.label}</Switch>
    </Field>
  ),
  Select: ({ p, a11yRef }) => (
    <Field p={p}>
      <Select
        ref={a11yRef} options={(p.options ?? []).map((o) => ({ ...o, icon: icon(o.icon) }))} value={p.value ?? ""} onValueChange={(v) => p.setValue?.(v)}
        placeholder={p.placeholder} size={p.size} disabled={p.disabled} required={p.required} validation={p.isValid === false ? "error" : undefined}
      />
    </Field>
  ),
  TagInput: ({ p, a11yRef }) => (
    <Field p={p}>
      <TagInput
        ref={a11yRef} value={p.value ?? []} onValueChange={(v) => p.setValue?.(v)} suggestions={p.suggestions ?? []} placeholder={p.placeholder}
        max={p.max} disabled={p.disabled} required={p.required} validation={p.isValid === false ? "error" : undefined}
      />
    </Field>
  ),
  FileDrop: ({ p }) => (
    <FileDrop
      title={p.title} hint={p.hint} accept={p.accept} multiple={p.multiple} status={p.status} progress={p.progress} disabled={p.disabled}
      onFiles={(files) => p.onFiles?.({ files: files.map((f) => ({ name: f.name, size: f.size, type: f.type })) })}
    />
  ),

  /* ------------------------------------------------ Data */
  Badge: ({ p }) => <Badge tone={p.tone} variant={p.variant} size={p.size} icon={icon(p.icon, 12)}>{p.label ?? ""}</Badge>,
  Tag: ({ p }) => <Tag color={p.color} icon={icon(p.icon, 12)} onRemove={p.onRemove ? () => p.onRemove?.() : undefined}>{p.label ?? ""}</Tag>,
  ResourceChip: ({ p }) => (
    <ResourceChip name={p.name ?? ""} monogram={p.monogram} color={p.color} avatarUrl={safeUrl(p.avatarUrl)} disabled={p.disabled} onClick={p.onClick ? () => p.onClick?.() : undefined} />
  ),
  Avatar: ({ p }) => <Avatar name={p.name ?? ""} src={safeUrl(p.src)} size={p.size} status={p.status} bot={p.bot} />,
  AvatarStack: ({ p }) => <AvatarStack people={(p.people ?? []).map((x) => ({ name: x.name, src: safeUrl(x.src) }))} max={p.max} size={p.size} />,
  StatusPill: ({ p }) => <StatusPill status={p.status} label={p.label} detail={p.detail} />,
  DeltaPill: ({ p }) => <DeltaPill value={p.value ?? ""} delta={p.delta ?? 0} tone={p.tone} />,
  Stat: ({ p }) => <Stat label={p.label ?? ""} value={p.value ?? ""} delta={p.delta ?? null} unit={p.unit} spark={p.spark} tone={p.tone} icon={icon(p.icon)} />,
  Sparkline: ({ p }) => <Sparkline data={p.data ?? []} height={p.height} tone={p.tone} area={p.area} animate={p.animate} />,
  PropertyGrid: ({ p }) => <PropertyGrid rows={p.rows ?? []} collapsibleGroups={p.collapsibleGroups} />,
  Timeline: ({ p }) => <Timeline items={(p.items ?? []).map((i) => ({ ...i, icon: icon(i.icon) }))} />,
  Tree: ({ p }) => (
    <Tree
      nodes={treeNodes(p.nodes)} selected={p.selected ?? ""} onSelectedChange={(id) => p.setSelected?.(id)} defaultExpanded={p.expanded}
      indentGuides={p.indentGuides} onActivate={p.onActivate ? (node) => p.onActivate?.({ nodeId: node.id }) : undefined}
    />
  ),
  ResourceTable: ({ p }) => <ResourceTable rows={p.rows ?? []} />,
  DataGrid: ({ p }) => (
    <DataGrid
      columns={p.columns ?? []} rows={p.rows ?? []} defaultSort={p.sort ?? null} selectable={p.selectable} selected={p.selected ?? []}
      onSelectedChange={(ids) => p.setSelected?.(ids)} resizableColumns={p.resizableColumns} stickyHeader={p.stickyHeader} density={p.density}
      maxHeight={p.maxHeight} loading={p.loading} onRowActivate={p.onRowActivate ? (row) => p.onRowActivate?.({ rowId: row.id }) : undefined}
    />
  ),

  /* ------------------------------------------------ Feedback */
  Banner: ({ p, child }) => (
    <Banner tone={p.tone} title={p.title} action={child(p.action)} onDismiss={p.onDismiss ? () => p.onDismiss?.() : undefined}>{p.text}</Banner>
  ),
  InlineAlert: ({ p }) => <InlineAlert tone={p.tone} title={p.title} icon={icon(p.icon)}>{p.text}</InlineAlert>,
  ProgressBar: ({ p }) => (
    <ProgressBar value={p.value ?? 0} max={p.max} indeterminate={p.indeterminate} tone={p.tone} size={p.size} label={p.label} showValue={p.showValue} />
  ),
  ProgressSteps: ({ p }) => <ProgressSteps steps={p.steps ?? []} orientation={p.orientation} />,
  EmptyState: ({ p, child }) => <EmptyState title={p.title} description={p.description} icon={icon(p.icon, 20)} actions={child(p.actions)} size={p.size} />,
  ErrorCard: ({ p }) => (
    <ErrorCard
      title={p.title} message={p.message} stack={p.stack}
      onRetry={p.onRetry ? () => p.onRetry?.() : undefined} onReport={p.onReport ? () => p.onReport?.() : undefined}
    />
  ),

  /* ------------------------------------------------ Navigation */
  Accordion: ({ p, child }) => (
    <Accordion
      items={(p.items ?? []).map((i) => ({ ...i, content: child(i.content), icon: icon(i.icon) }))} type={p.type} variant={p.variant} defaultValue={p.value ?? []}
    />
  ),
  Stepper: ({ p, child }) => {
    const current = p.current ?? 0;
    return (
      <Stepper steps={p.steps ?? []} current={current} onCurrentChange={(i) => p.setCurrent?.(i)} onFinish={p.onFinish ? () => p.onFinish?.() : undefined}>
        {p.children?.[current] !== undefined ? child(p.children[current]) : undefined}
      </Stepper>
    );
  },

  /* ------------------------------------------------ AI */
  Markdown: ({ p }) => <Markdown source={p.source ?? ""} streaming={p.streaming} />,
  CodeBlock: ({ p }) => (
    <CodeBlock
      code={p.code ?? ""} language={p.language} filename={p.filename} variant={p.variant} showLineNumbers={p.showLineNumbers} wrap={p.wrap}
      maxHeight={p.maxHeight} label={p.label} applied={p.applied}
      onApply={p.onApply ? () => p.onApply?.() : undefined} onInsert={p.onInsert ? () => p.onInsert?.() : undefined}
    />
  ),
  ToolRun: ({ p }) => (p.call ? <ToolRun call={p.call} /> : null),
  PlanChecklist: ({ p }) => (
    <PlanChecklist items={p.items ?? []} title={p.title} variant={p.variant} onToggle={p.onToggle ? (itemId) => p.onToggle?.({ itemId }) : undefined} />
  ),
  PermissionPrompt: ({ p }) => (
    <PermissionPrompt
      action={p.action} title={p.title} description={p.description} assistantName={p.assistantName}
      decided={p.decided ? (p.decided as PermissionDecision) : undefined} decidedNote={p.decidedNote}
      onDecision={(decision, note) => {
        p.setDecided?.(decision);
        p.setDecidedNote?.(note ?? "");
        p.onDecision?.();
      }}
    />
  ),
  DiffReview: DiffReviewView,
  DecisionCard: ({ p }) => (
    <DecisionCard
      options={p.options ?? []} title={p.title} value={p.value ?? ""} onValueChange={(v) => p.setValue?.(v)}
      onConfirm={(id) => {
        p.setValue?.(id);
        p.onConfirm?.();
      }}
    />
  ),
  AgentStatus: ({ p }) => <AgentStatus state={p.state ?? "idle"} name={p.name} detail={p.detail} model={p.model} elapsedMs={p.elapsedMs} compact={p.compact} />,
  TokenUsage: ({ p }) => (
    <TokenUsage input={p.input} output={p.output} cached={p.cached} cost={p.cost} currency={p.currency} budget={p.budget} period={p.period} history={p.history ?? []} />
  ),
  WorkflowGraph: ({ p }) => (
    <WorkflowGraph nodes={p.nodes ?? []} edges={p.edges ?? []} direction={p.direction} onNodeClick={p.onNodeClick ? (nodeId) => p.onNodeClick?.({ nodeId }) : undefined} />
  ),
  InsightCarousel: ({ p }) => <InsightCarousel insights={p.insights ?? []} pageSize={p.pageSize} />,
  Blueprint: BlueprintView,
  Question: QuestionView,
  ReviewFinding: ReviewFindingView,
};
