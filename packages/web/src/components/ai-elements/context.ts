import type { Html } from "effect/ui/html";
import { popupEvents } from "../../lib/ui.ts";
import { ButtonLink } from "../ui/button.ts";
import { HoverCard, HoverCardContent, hoverCardProps, HoverCardTrigger } from "../ui/hover-card.ts";
import { Progress, ProgressRoot } from "../ui/progress.ts";

export interface ContextUsage { readonly input: number; readonly output: number; readonly reasoning: number; readonly limit: number }

export const formatTokens = (value: number) =>
  value < 1000 ? String(value) : `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;

/** How much of the context window is used, with the split on hover or press. */
export const Context = <M>(
  h: Html.H<M>,
  options: { readonly usage: ContextUsage; readonly open: boolean; readonly onOpenChange: (open: boolean) => M },
) => {
  const { onOpenChange, open, usage } = options;
  const used = usage.input + usage.output + usage.reasoning;
  const percent = Math.round((used / usage.limit) * 100);
  return HoverCard(h, {
    props: { ...hoverCardProps, open },
    onEmit: popupEvents(onOpenChange),
    view: (card) =>
      h.div.children(
        HoverCardTrigger(h, card, {
          // The kit's trigger has to be an `<a>`. This one leads nowhere, so it is a button to the reader.
          element: ButtonLink(h, { variant: "outline", size: "sm", class: "cursor-default" })
            .attrs({ role: "button", tabindex: "0" })
            .on("click", onOpenChange(true)),
          delay: 10,
          closeDelay: 100,
        }).children(`${percent}% context`),
        HoverCardContent(h, card, { class: "flex w-64 flex-col gap-3" })?.children(
          h.div.class("flex items-center justify-between gap-3 text-sm").children(
            h.span.class("font-medium").children("Context"),
            h.span.class("text-muted-foreground").children(`${formatTokens(used)} / ${formatTokens(usage.limit)}`),
          ),
          Progress(h, {
            props: { value: percent },
            view: (progress) => ProgressRoot(h, progress).attr("aria-label", "Context used"),
          }),
          h.div.class("flex flex-col gap-1 text-sm").children(
            ([["Input", usage.input], ["Output", usage.output], ["Reasoning", usage.reasoning]] as const).map(([label, value]) =>
              h.div.class("flex justify-between gap-3").children(
                h.span.class("text-muted-foreground").children(label),
                h.span.children(formatTokens(value)),
              ),
            ),
          ),
        ),
      ),
  });
};
