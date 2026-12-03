import type { ReactNode } from "react";
import { Icons } from "@horizonloop/ui";

export type Platform = "web" | "android" | "apple" | "windows" | "linux" | "agent";

const NAME: Record<Platform, string> = { web: "Web", android: "Android", apple: "Apple", windows: "Windows", linux: "Linux", agent: "Coding agent" };

/** Platform marks drawn as the site's line icons: 24px grid, 1.75 stroke, round caps (Lucide's style, as the
 * Platforms section's phone glyphs), so they sit beside them in currentColor. The web is Lucide's globe, a coding agent its bot. */
const PATHS: Record<Exclude<Platform, "web" | "agent">, ReactNode> = {
  android: (
    <>
      <path d="M4.5 17.5a7.5 7.5 0 0 1 15 0Z" />
      <path d="M7.6 10.6 5.8 8M16.4 10.6 18.2 8" />
      <circle cx="9" cy="14.2" r=".6" fill="currentColor" />
      <circle cx="15" cy="14.2" r=".6" fill="currentColor" />
    </>
  ),
  apple: (
    <>
      <path d="M12 8.2c-1.1-.8-2.3-1.1-3.4-.9C6.3 7.7 4.8 9.7 4.8 12.6c0 3.9 2.5 8.4 4.6 8.4 1 0 1.5-.6 2.6-.6s1.6.6 2.6.6c2.1 0 4.6-4.5 4.6-8.4 0-2.9-1.5-4.9-3.8-5.3-1.1-.2-2.3.1-3.4.9Z" />
      <path d="M12 8.2c0-2.2 1.3-4 3.2-4.7" />
    </>
  ),
  windows: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
    </>
  ),
  linux: (
    <>
      <path d="M12 3c-2.2 0-3.4 1.8-3.4 4.1 0 1.3-.5 2.3-1.3 3.5C6 12.4 5 14.4 5 16.6 5 19 6.9 20.5 9 20.5h6c2.1 0 4-1.5 4-3.9 0-2.2-1-4.2-2.3-6-.8-1.2-1.3-2.2-1.3-3.5C15.4 4.8 14.2 3 12 3Z" />
      <path d="M9.6 20.5c-.4-2.6.4-6.3 2.4-6.3s2.8 3.7 2.4 6.3" />
      <path d="M11 9h2l-1 1.1Z" />
      <circle cx="10.6" cy="7" r=".5" fill="currentColor" />
      <circle cx="13.4" cy="7" r=".5" fill="currentColor" />
    </>
  ),
};

export function PlatformIcon({ platform }: { platform: Platform }) {
  if (platform === "web") return <Icons.Globe aria-label={NAME.web} />;
  if (platform === "agent") return <Icons.Bot aria-label={NAME.agent} />;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={NAME[platform]}>
      {PATHS[platform]}
    </svg>
  );
}
