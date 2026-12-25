import type { Html } from "effect/ui/html";
import type { Popover as KitPopover } from "effect/ui/kit";
import { cn, type El, type Parts, type Styled, styled } from "../../lib/ui.ts";

export { Popover } from "effect/ui/kit";

type PopoverParts = Parts<typeof KitPopover>;

/** shadcn's defaults for `PopoverContent`. The kit takes them on the root. */
export const popoverProps = { side: "bottom", align: "center", sideOffset: 4 } as const;

export const PopoverTrigger = <M>(h: Html.H<M>, popover: PopoverParts, element: El<M, "button"> = h.button) =>
  popover.trigger({ element: element.attr("data-slot", "popover-trigger") });

export const PopoverContent = <M>(h: Html.H<M>, popover: PopoverParts, options: Styled = {}) => {
  const portal = popover.portal(h.div);
  return (
    portal &&
    popover
      .popup(h.div.attr("data-slot", "popover-content").class(cn("z-50 flex w-72 origin-(--transform-origin) flex-col gap-2.5 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", options.class)))
      .forward((popup) => portal.children(popover.positioner(h.div.class("isolate z-50")).children(popup)))
  );
};

export const PopoverHeader = styled("div", "popover-header", "flex flex-col gap-0.5 text-sm");

export const PopoverTitle = <M>(h: Html.H<M>, popover: PopoverParts, options: Styled = {}) =>
  popover.title(h.h2.attr("data-slot", "popover-title").class(cn("font-medium", options.class)));

export const PopoverDescription = <M>(h: Html.H<M>, popover: PopoverParts, options: Styled = {}) =>
  popover.description(
    h.p.attr("data-slot", "popover-description").class(cn("text-muted-foreground", options.class)),
  );
