import type { Html } from "effect/ui/html";
import { cn, type Styled } from "../../lib/ui.ts";

export const AspectRatio = <M>(h: Html.H<M>, options: Styled & { readonly ratio: number }) =>
  h.div
    .attr("data-slot", "aspect-ratio")
    .style({ "--ratio": String(options.ratio) })
    .class(cn("relative aspect-(--ratio)", options.class));
