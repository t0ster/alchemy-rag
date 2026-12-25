import { X } from "lucide";
import type { Html } from "effect/ui/html";
import type { Dialog as KitDialog } from "effect/ui/kit";
import { cn, type El, Icon, type Parts, type Styled, styled } from "../../lib/ui.ts";
import { Button } from "./button.ts";

export { Dialog } from "effect/ui/kit";

type DialogParts = Parts<typeof KitDialog>;

export const DialogTrigger = <M>(h: Html.H<M>, dialog: DialogParts, element: El<M, "button"> = h.button) =>
  dialog.trigger(element.attr("data-slot", "dialog-trigger"));

export const DialogClose = <M>(h: Html.H<M>, dialog: DialogParts, element: El<M, "button"> = h.button) =>
  dialog.close(element.attr("data-slot", "dialog-close"));

export const DialogOverlay = <M>(h: Html.H<M>, dialog: DialogParts, options: Styled = {}) =>
  dialog.backdrop(h.div.attr("data-slot", "dialog-overlay").class(cn("fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0", options.class)));

export const DialogContent = <M>(
  h: Html.H<M>,
  dialog: DialogParts,
  options: Styled & { readonly showCloseButton?: boolean } = {},
) => {
  const portal = dialog.portal(h.div.attr("data-slot", "dialog-portal"));
  return (
    portal &&
    dialog.popup(h.div.attr("data-slot", "dialog-content").class(cn("fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", options.class))).forward((popup) =>
      portal.children(
        DialogOverlay(h, dialog),
        popup.children(
          (options.showCloseButton ?? true) &&
            DialogClose(h, dialog, Button(h, { variant: "ghost", size: "icon-sm", class: "absolute top-2 right-2" })).children(
              Icon(h, X),
              h.span.class("sr-only").children("Close"),
            ),
        ),
      ),
    )
  );
};

export const DialogHeader = styled("div", "dialog-header", "flex flex-col gap-2");

export const DialogFooter = <M>(
  h: Html.H<M>,
  options: Styled & { readonly showCloseButton?: DialogParts } = {},
) =>
  h.div
    .attr("data-slot", "dialog-footer")
    .class(cn("-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end", options.class))
    .forward((footer) =>
      footer.children(
        options.showCloseButton &&
          options.showCloseButton.close(Button(h, { variant: "outline" })).children("Close"),
      ),
    );

export const DialogTitle = <M>(h: Html.H<M>, dialog: DialogParts, options: Styled = {}) =>
  dialog.title(h.h2.attr("data-slot", "dialog-title").class(cn("cn-font-heading text-base leading-none font-medium", options.class)));

export const DialogDescription = <M>(h: Html.H<M>, dialog: DialogParts, options: Styled = {}) =>
  dialog.description(h.p.attr("data-slot", "dialog-description").class(cn("text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground", options.class)));
