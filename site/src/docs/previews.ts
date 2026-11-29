import type { ComponentType } from "react";

/* The stories in .design-sync/previews, one lazy chunk per component. The docs page renders a component's first story
 * where its zero-prop demo is not the component on its own; the example frames (frame.tsx) render every story. */
const LOADERS = import.meta.glob<Record<string, ComponentType>>("../../../.design-sync/previews/*.tsx");

export function loadStory(component: string, story: string): Promise<ComponentType> {
  const load = LOADERS[`../../../.design-sync/previews/${component}.tsx`];
  if (!load) return Promise.reject(new Error(`No stories for ${component}`));
  return load().then((mod) => {
    const Story = mod[story];
    if (!Story) throw new Error(`No story ${story} in ${component}`);
    return Story;
  });
}
