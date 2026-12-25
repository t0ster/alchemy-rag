import type { Html } from "effect/ui/html";
import { Separator as KitSeparator } from "effect/ui/kit";
import { cn, type Styled } from "../../lib/ui.ts";

export const Separator = <M>(
  h: Html.H<M>,
  options: Styled & { readonly orientation?: "horizontal" | "vertical"; readonly slot?: string } = {},
) =>
  KitSeparator(h, {
    element: h.div.attr("data-slot", options.slot ?? "separator").class(cn("shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch", options.class)),
    props: { orientation: options.orientation ?? "horizontal" },
  });
