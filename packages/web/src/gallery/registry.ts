import { AppRoute } from "../routes.ts";
import { aiElements } from "./ai-elements.ts";
import { basics } from "./basics.ts";
import { blocks } from "./blocks.ts";
import type { Entry } from "./demo.ts";
import { forms } from "./forms.ts";
import { overlays } from "./overlays.ts";
import { screens } from "./screens.ts";

/** Every component's page, by its name in the URL, in the order of the menu. */
export const entries: ReadonlyArray<readonly [name: string, entry: Entry]> = Object.entries<Entry>({
  ...basics,
  ...blocks,
  ...forms,
  ...overlays,
}).sort(([a], [b]) => a.localeCompare(b));

export const sections = {
  blocks: {
    title: "Blocks",
    description: "Whole screens made of the components here, each in the states it can be in. The first five are the featured blocks of shadcn/ui.",
    index: AppRoute.Blocks.href(),
    href: (name: string) => AppRoute.Block.href({ params: { name } }),
    entries: screens,
  },
  components: {
    title: "Components",
    description: "All 65 components of shadcn/ui and its date picker, built with Effect UI. Everything here is live.",
    index: AppRoute.Gallery.href(),
    href: (name: string) => AppRoute.Component.href({ params: { name } }),
    entries,
  },
  "ai-elements": {
    title: "AI Elements",
    description: "The 21 patterns of shadcn/ui for an agent's chat, made of the components here. The agent is a script that plays in your browser.",
    index: AppRoute.AiElements.href(),
    href: (name: string) => AppRoute.AiElement.href({ params: { name } }),
    entries: aiElements,
  },
};
