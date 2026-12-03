import { useState } from "react";
import { SegmentedControl } from "@horizonloop/ui";
import { PlatformIcon } from "./PlatformIcon";
import type { Platform } from "./PlatformIcon";

/** One framework on a tab: what the guide head shows for it. */
export interface GuideVariant {
  id: string;
  label: string;
  stack: string;
  platforms: Platform[];
}
/** One tab (Web, Mobile, Desktop) and its frameworks. */
export interface GuideTab<V extends GuideVariant> {
  id: string;
  label: string;
  variants: V[];
}

export interface PlatformGuideState<V extends GuideVariant> {
  tab: GuideTab<V>;
  setTab: (id: string) => void;
  variant: V;
  setVariant: (id: string) => void;
}

/** The tab showing, and per tab the framework picked. */
export function usePlatformGuide<V extends GuideVariant>(tabs: GuideTab<V>[]): PlatformGuideState<V> {
  const [id, setTab] = useState(tabs[0].id);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const tab = tabs.find((t) => t.id === id) ?? tabs[0];
  const variant = tab.variants.find((v) => v.id === picked[tab.id]) ?? tab.variants[0];
  return { tab, setTab, variant, setVariant: (v) => setPicked((p) => ({ ...p, [tab.id]: v })) };
}

/** A variant's platform marks, the hero sections' line icons. */
export function PlatformIcons({ platforms }: { platforms: Platform[] }) {
  return <span className="hv-icons">{platforms.map((p) => <PlatformIcon key={p} platform={p} />)}</span>;
}

/** The guide's header row: the tabs, then (`pick`) a switch between the tab's frameworks and the picked one's
 * platforms and stack. The home page's install card and Install section, and /a2ui/'s renderers, share it. */
export function GuideHead<V extends GuideVariant>({ tabs, state, label, pick }: { tabs: GuideTab<V>[]; state: PlatformGuideState<V>; label: string; pick?: boolean }) {
  const { tab, setTab, variant, setVariant } = state;
  return (
    <div className="guide-head hz-hairline-b">
      <div className="guide-tabs">
        <SegmentedControl aria-label={label} value={tab.id} onValueChange={setTab} options={tabs.map((t) => ({ value: t.id, label: t.label }))} />
      </div>
      {pick && (
        <span className="guide-meta">
          {tab.variants.length > 1 && (
            <SegmentedControl size="sm" aria-label={`${tab.label} with`} value={variant.id} onValueChange={setVariant}
              options={tab.variants.map((v) => ({ value: v.id, label: v.label }))} />
          )}
          <span className="guide-stack"><PlatformIcons platforms={variant.platforms} /><span className="mono">{variant.stack}</span></span>
        </span>
      )}
    </div>
  );
}
