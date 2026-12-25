import { X } from "lucide";
import type { Html } from "effect/ui/html";
import { cn, type El, Icon, type Parts, type Styled, styled } from "../../lib/ui.ts";
import { Button } from "./button.ts";
import type { Dialog } from "./dialog.ts";

/** A sheet is a dialog at an edge of the screen, as in shadcn. */
export { Dialog as Sheet } from "effect/ui/kit";

type SheetParts = Parts<typeof Dialog>;

export const SheetTrigger = <M>(h: Html.H<M>, sheet: SheetParts, element: El<M, "button"> = h.button) =>
  sheet.trigger(element.attr("data-slot", "sheet-trigger"));

export const SheetClose = <M>(h: Html.H<M>, sheet: SheetParts, element: El<M, "button"> = h.button) =>
  sheet.close(element.attr("data-slot", "sheet-close"));

export const SheetOverlay = <M>(h: Html.H<M>, sheet: SheetParts, options: Styled = {}) =>
  sheet.backdrop(h.div.attr("data-slot", "sheet-overlay").class(cn("fixed inset-0 z-50 bg-black/10 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs", options.class)));

export const SheetContent = <M>(
  h: Html.H<M>,
  sheet: SheetParts,
  options: Styled & {
    readonly side?: "top" | "right" | "bottom" | "left";
    readonly showCloseButton?: boolean;
  } = {},
) => {
  const portal = sheet.portal(h.div.attr("data-slot", "sheet-portal"));
  return (
    portal &&
    sheet
      .popup(
        h.div
          .attrs({ "data-slot": "sheet-content", "data-side": options.side ?? "right" })
          .class(cn("fixed z-50 flex flex-col gap-4 bg-popover bg-clip-padding text-sm text-popover-foreground shadow-lg transition duration-200 ease-in-out data-ending-style:opacity-0 data-starting-style:opacity-0 data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=bottom]:data-ending-style:translate-y-[2.5rem] data-[side=bottom]:data-starting-style:translate-y-[2.5rem] data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=left]:data-ending-style:translate-x-[-2.5rem] data-[side=left]:data-starting-style:translate-x-[-2.5rem] data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=right]:data-ending-style:translate-x-[2.5rem] data-[side=right]:data-starting-style:translate-x-[2.5rem] data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=top]:data-ending-style:translate-y-[-2.5rem] data-[side=top]:data-starting-style:translate-y-[-2.5rem] data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm", options.class)),
      )
      .forward((popup) =>
        portal.children(
          SheetOverlay(h, sheet),
          popup.children(
            (options.showCloseButton ?? true) &&
              SheetClose(h, sheet, Button(h, { variant: "ghost", size: "icon-sm", class: "absolute top-3 right-3" })).children(
                Icon(h, X),
                h.span.class("sr-only").children("Close"),
              ),
          ),
        ),
      )
  );
};

export const SheetHeader = styled("div", "sheet-header", "flex flex-col gap-0.5 p-4");
export const SheetFooter = styled("div", "sheet-footer", "mt-auto flex flex-col gap-2 p-4");

export const SheetTitle = <M>(h: Html.H<M>, sheet: SheetParts, options: Styled = {}) =>
  sheet.title(h.h2.attr("data-slot", "sheet-title").class(cn("cn-font-heading text-base font-medium text-foreground", options.class)));

export const SheetDescription = <M>(h: Html.H<M>, sheet: SheetParts, options: Styled = {}) =>
  sheet.description(h.p.attr("data-slot", "sheet-description").class(cn("text-sm text-muted-foreground", options.class)));
