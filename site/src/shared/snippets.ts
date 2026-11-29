import type { Language } from "@horizonloop/ui";

/** One component in each runtime: the React code and its GPUI, Compose and SwiftUI counterparts, checked against those
 * libraries' APIs. The home page's runtime tabs and the docs page's Usage tabs show the same snippets; add a component
 * here only with snippets verified in ../horizon-gpui and ../horizon-native. */
export interface RuntimeSnippet {
  id: "react" | "gpui" | "compose" | "swift";
  label: string;
  /** Short tab label on the docs page. */
  tab: string;
  file: string;
  language: Language;
  code: string;
}
export interface ComponentSnippets {
  runtimes: RuntimeSnippet[];
  /** Where Horizon Mobile has no counterpart: the building block its snippets use instead. */
  mobileClosest?: string;
}

/* Swift has no tokenizer of its own; its call-and-closure syntax reads correctly through the Kotlin one. */
export const SNIPPETS: Record<string, ComponentSnippets> = {
  Toolbar: {
    mobileClosest: "HzIconButton row",
    runtimes: [
      {
        id: "react", label: "React", tab: "tsx", file: "Tools.tsx", language: "tsx",
        code: `import { Icons, Key, Toolbar, ToolbarSeparator } from "@horizonloop/ui";

<Toolbar aria-label="Canvas tools">
  <Key icon={<Icons.Pointer />} label="Select" />
  <Key icon={<Icons.StickyNote />} label="Note" defaultPressed live />
  <ToolbarSeparator />
  <Key icon={<Icons.Sparkles />} label="Ask Apollo" tone="ai" />
</Toolbar>`,
      },
      {
        id: "gpui", label: "GPUI · Rust", tab: "rs", file: "tools.rs", language: "rust",
        code: `use horizon::prelude::*;

Toolbar::new("canvas")
    .aria_label("Canvas tools")
    .child(Key::new("select", IconName::Pointer).label("Select"))
    .child(Key::new("note", IconName::StickyNote).default_pressed(true))
    .child(ToolbarSeparator::new())
    .child(Key::new("ask", IconName::Sparkles).tone(KeyTone::Ai))`,
      },
      {
        id: "compose", label: "Compose", tab: "kt", file: "Tools.kt", language: "kotlin",
        code: `// Mobile has no Toolbar: round HzIconButtons, the on one raised.
Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
    HzIconButton(HzIcons.Search, "Search", { tool = 0 }, on = tool == 0)
    HzIconButton(HzIcons.Terminal, "Terminal", { tool = 1 }, on = tool == 1)
    HzIconButton(HzIcons.Sparkle, "Ask Apollo", { tool = 2 }, on = tool == 2)
}`,
      },
      {
        id: "swift", label: "SwiftUI", tab: "swift", file: "Tools.swift", language: "kotlin",
        code: `// Mobile has no Toolbar: HzIconButton(isOn:) in an HStack.
HStack(spacing: 4) {
    HzIconButton(.search, label: "Search", isOn: tool == 0) { tool = 0 }
    HzIconButton(.terminal, label: "Terminal", isOn: tool == 1) { tool = 1 }
    HzIconButton(.spark, label: "Ask Apollo", isOn: tool == 2) { tool = 2 }
}`,
      },
    ],
  },
};
