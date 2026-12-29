import type { SessionUsage } from "@alchemy.run/ai/Session";
import type { Texts } from "@lad2/texts/texts";
import type { Html } from "effect/ui/html";
import { popupEvents } from "../lib/ui.ts";
import { ButtonLink } from "../button.ts";
import { HoverCard, HoverCardContent, hoverCardProps, HoverCardTrigger } from "../hover-card.ts";
import { Progress, ProgressRoot } from "../progress.ts";

export type ContextUsage = SessionUsage | { readonly input: number; readonly output: number; readonly reasoning: number; readonly limit: number }

export const formatTokens = (value: number) =>
  value < 1000 ? String(value) : `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;

/** How much of the context window is used, with the split on hover or press. */
export const Context = <M>(
  h: Html.H<M>,
  options: { readonly t: Texts; readonly usage: ContextUsage; readonly open: boolean; readonly onOpenChange: (open: boolean) => M },
) => {
  const { onOpenChange, open, usage, t } = options;
  const used = "used" in usage ? usage.used : usage.input + usage.output + usage.reasoning;
  const size = "size" in usage ? usage.size : usage.limit;
  const percent = (used / size) * 100;
  const label = percent > 0 && percent < 1 ? "<1" : Math.round(percent);

  return HoverCard(h, {
    props: { ...hoverCardProps, open },
    onEmit: popupEvents(onOpenChange),
    view: (card) =>
      h.div.children(
        HoverCardTrigger(h, card, {
          // The kit's trigger has to be an `<a>`. This one leads nowhere, so it is a button to the reader.
          element: ButtonLink(h, { variant: "outline", size: "sm", class: "cursor-default @max-sm/prompt:px-1.5" })
            .attrs({ role: "button", tabindex: "0", "aria-label": `${label}% ${t("chat.contextLabel")}` })
            .on("click", onOpenChange(true)),
          delay: 10,
          closeDelay: 100,
        }).children(`${label}%`, h.span.class("@max-lg/prompt:hidden").children(t("chat.contextLabel"))),
        HoverCardContent(h, card, { class: "flex w-64 flex-col gap-3" })?.children(
          h.div.class("flex items-center justify-between gap-3 text-sm").children(
            h.span.class("font-medium").children(t("chat.context")),
            h.span.class("text-muted-foreground").children(`${formatTokens(used)} / ${formatTokens(size)}`),
          ),
          Progress(h, {
            props: { value: percent },
            view: (progress) => ProgressRoot(h, progress).attr("aria-label", t("chat.contextUsed")),
          }),
          "input" in usage && h.div.class("flex flex-col gap-1 text-sm").children(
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
