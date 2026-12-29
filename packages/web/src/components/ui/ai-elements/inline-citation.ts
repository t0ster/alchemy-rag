import type { Html } from "effect/ui/html";
import { ArrowUpRight } from "lucide";
import { Icon, popupEvents } from "../lib/ui.ts";
import { ButtonLink } from "../button.ts";
import { HoverCard, HoverCardContent, hoverCardProps, HoverCardTrigger } from "../hover-card.ts";

export interface CitationSource { readonly url: string; readonly label?: string; readonly title: string; readonly description: string }

/** A source in the sentence. Its card opens on hover and keyboard focus. The kit's trigger is a link, so a press opens the source. */
export const InlineCitation = <M>(
  h: Html.H<M>,
  options: { readonly key?: string; readonly source: CitationSource; readonly open: boolean; readonly onOpenChange: (open: boolean) => M },
) => {
  const { onOpenChange, open, source } = options;
  const host = source.url.startsWith("/api/documents/") ? "Open PDF" : new URL(source.url).hostname.replace(/^www\./, "");
  return HoverCard(h, {
    key: options.key ?? source.url,
    props: { ...hoverCardProps, open },
    onEmit: popupEvents(onOpenChange),
    view: (card) =>
      h.span.children(
        HoverCardTrigger(h, card, {
          element: ButtonLink(h, { variant: "secondary", size: "xs" }).attrs({ href: source.url, target: "_blank", rel: "noreferrer" }),
          delay: 10,
          closeDelay: 100,
        }).children(source.label ?? host),
        HoverCardContent(h, card, { class: "flex w-64 flex-col gap-1" })?.children(
          h.div.class("font-medium").children(source.title),
          h.p.class("text-muted-foreground").children(source.description),
          h.a
            .attrs({ href: source.url, target: "_blank", rel: "noreferrer" })
            .class("mt-1 inline-flex w-fit items-center gap-1 text-xs font-medium text-foreground underline underline-offset-4 hover:decoration-2")
            .children(host, Icon(h, ArrowUpRight, { class: "size-3.5" }), h.span.class("sr-only").children(" (opens in a new tab)")),
        ),
      ),
  });
};
