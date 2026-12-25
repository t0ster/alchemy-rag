import { AppRoute } from "#routes";
import { aiElements } from "./examples/ai-elements.ts";
import { basics } from "./examples/basics.ts";
import { largerComponents } from "./examples/larger-components.ts";
import type { Entry } from "./demo.ts";
import { forms } from "./examples/forms.ts";
import { overlays } from "./examples/overlays.ts";
import { viewed } from "./viewed.ts";

/** Every component's page, by its name in the URL, in the order of the menu. */
export const entries: ReadonlyArray<readonly [name: string, entry: Entry]> = Object.entries<Entry>({
  ...basics,
  ...largerComponents,
  ...forms,
  ...overlays,
}).sort(([a], [b]) => a.localeCompare(b));

export const sections = {
  ...viewed,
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
