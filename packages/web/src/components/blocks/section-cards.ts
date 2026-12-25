import type { Html } from "effect/ui/html";
import { TrendingDown, TrendingUp } from "lucide";
import { Icon } from "../../lib/ui.ts";
import { Badge } from "../ui/badge.ts";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "../ui/card.ts";
import { Skeleton } from "../ui/skeleton.ts";

export interface SectionCard {
  readonly title: string;
  readonly value: string;
  readonly change: string;
  readonly trend: "up" | "down" | "flat";
  readonly summary: string;
  readonly detail: string;
}

/** Figures with their change. `undefined` until they have loaded. Draw it in a `@container/main`. */
export const SectionCards = <M>(h: Html.H<M>, options: { readonly cards: ReadonlyArray<SectionCard> | undefined }) =>
  h.div
    .class("grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card")
    .children(
      options.cards === undefined
        ? [0, 1, 2, 3].map(() =>
            Card(h, { class: "@container/card" }).children(
              CardHeader(h).children(
                Skeleton(h, { class: "h-5 w-28" }),
                Skeleton(h, { class: "h-8 w-32 @[250px]/card:h-9" }),
                CardAction(h).children(Skeleton(h, { class: "h-5 w-16 rounded-full" })),
              ),
              CardFooter(h, { class: "flex-col items-start gap-1.5" }).children(
                Skeleton(h, { class: "h-5 w-40 bg-foreground/8" }),
                Skeleton(h, { class: "h-5 w-32 bg-foreground/8" }),
              ),
            ),
          )
        : options.cards.map((card) => {
            const trend = { up: TrendingUp, down: TrendingDown, flat: undefined }[card.trend];
            return Card(h, { class: "@container/card" }).key(card.title).children(
              CardHeader(h).children(
                CardDescription(h).children(card.title),
                CardTitle(h, { class: "text-2xl font-semibold tabular-nums @[250px]/card:text-3xl" }).children(card.value),
                CardAction(h).children(Badge(h, { variant: "outline" }).children(trend && Icon(h, trend), card.change)),
              ),
              CardFooter(h, { class: "flex-col items-start gap-1.5 text-sm" }).children(
                h.div.class("line-clamp-1 flex gap-2 font-medium").children(card.summary, trend && Icon(h, trend, { class: "size-4" })),
                h.div.class("text-muted-foreground").children(card.detail),
              ),
            );
          }),
    );
