import { AppRoute } from "#routes";
import { screens } from "./screens.ts";
import { shadcnBlocks } from "./examples/shadcn-blocks.ts";

/** The sections whose entries fill a page, so each state is framed at the size of a device. */
export const viewed = {
  screens: {
    title: "Screens",
    description: "The product's own pages, each in the states it can be in.",
    index: AppRoute.Screens.href(),
    href: (name: string) => AppRoute.Screen.href({ params: { name } }),
    /** The state alone, at full size. */
    fullSize: (name: string, step: string | undefined, state: string) =>
      step === undefined
        ? AppRoute.ScreenFullSize.href({ params: { name, state } })
        : AppRoute.StepFullSize.href({ params: { name, step, state } }),
    entries: screens,
  },
  blocks: {
    title: "Blocks",
    description: "The featured blocks of shadcn/ui, to take parts and ideas from.",
    index: AppRoute.Blocks.href(),
    href: (name: string) => AppRoute.Block.href({ params: { name } }),
    fullSize: (name: string, _: string | undefined, state: string) => AppRoute.BlockFullSize.href({ params: { name, state } }),
    entries: shadcnBlocks,
  },
};
