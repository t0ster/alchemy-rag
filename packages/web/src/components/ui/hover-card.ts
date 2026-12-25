import type { Html } from "effect/ui/html";
import type { PreviewCard } from "effect/ui/kit";
import { cn, type El, type Parts, type Styled } from "../../lib/ui.ts";

export { PreviewCard as HoverCard } from "effect/ui/kit";

type HoverCardParts = Parts<typeof PreviewCard>;

/** shadcn's defaults for `HoverCardContent`. The kit takes them on the root. */
export const hoverCardProps = { side: "bottom", align: "center", sideOffset: 4, alignOffset: 4 } as const;

export const HoverCardTrigger = <M>(
  h: Html.H<M>,
  hoverCard: HoverCardParts,
  options: { readonly element: El<M, "a">; readonly delay?: number; readonly closeDelay?: number },
) =>
  hoverCard.trigger({
    element: options.element.attr("data-slot", "hover-card-trigger"),
    ...(options.delay === undefined ? {} : { delay: options.delay }),
    ...(options.closeDelay === undefined ? {} : { closeDelay: options.closeDelay }),
  });

export const HoverCardContent = <M>(h: Html.H<M>, hoverCard: HoverCardParts, options: Styled = {}) => {
  const portal = hoverCard.portal(h.div.attr("data-slot", "hover-card-portal"));
  return (
    portal &&
    hoverCard
      .popup(h.div.attr("data-slot", "hover-card-content").class(cn("z-50 w-64 origin-(--transform-origin) rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", options.class)))
      .forward((popup) => portal.children(hoverCard.positioner(h.div.class("isolate z-50")).children(popup)))
  );
};
