import type { Html } from "effect/ui/html";
import type { Dialog as KitDialog } from "effect/ui/kit";
import { cn, type El, type Parts, type Styled, styled } from "../../lib/ui.ts";
import { Button, type ButtonOptions } from "./button.ts";

export { AlertDialog } from "effect/ui/kit";

type Dialog = Parts<typeof KitDialog>;

export const AlertDialogTrigger = <M>(h: Html.H<M>, dialog: Dialog, element: El<M, "button"> = h.button) =>
  dialog.trigger(element.attr("data-slot", "alert-dialog-trigger"));

export const AlertDialogOverlay = <M>(h: Html.H<M>, dialog: Dialog, options: Styled = {}) =>
  dialog.backdrop(h.div.attr("data-slot", "alert-dialog-overlay").class(cn("fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0", options.class)));

export const AlertDialogContent = <M>(
  h: Html.H<M>,
  dialog: Dialog,
  options: Styled & { readonly size?: "default" | "sm" } = {},
) => {
  const portal = dialog.portal(h.div.attr("data-slot", "alert-dialog-portal"));
  return (
    portal &&
    dialog
      .popup(
        h.div
          .attrs({ "data-slot": "alert-dialog-content", "data-size": options.size ?? "default" })
          .class(cn("group/alert-dialog-content fixed top-1/2 left-1/2 z-50 grid w-full -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", options.class)),
      )
      .forward((popup) => portal.children(AlertDialogOverlay(h, dialog), popup))
  );
};

export const AlertDialogHeader = styled("div", "alert-dialog-header", "grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-4 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-left sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]");
export const AlertDialogFooter = styled("div", "alert-dialog-footer", "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end");
export const AlertDialogMedia = styled("div", "alert-dialog-media", "mb-2 inline-flex size-10 items-center justify-center rounded-md bg-muted sm:group-data-[size=default]/alert-dialog-content:row-span-2 *:[svg:not([class*='size-'])]:size-6");

export const AlertDialogTitle = <M>(h: Html.H<M>, dialog: Dialog, options: Styled = {}) =>
  dialog.title(h.h2.attr("data-slot", "alert-dialog-title").class(cn("cn-font-heading text-base font-medium sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2", options.class)));

export const AlertDialogDescription = <M>(h: Html.H<M>, dialog: Dialog, options: Styled = {}) =>
  dialog.description(h.p.attr("data-slot", "alert-dialog-description").class(cn("text-sm text-balance text-muted-foreground md:text-pretty *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground", options.class)));

export const AlertDialogAction = <M>(h: Html.H<M>, options: ButtonOptions<M> = {}) =>
  Button(h, { slot: "alert-dialog-action", ...options });

export const AlertDialogCancel = <M>(h: Html.H<M>, dialog: Dialog, options: ButtonOptions<M> = {}) =>
  dialog.close(Button(h, { slot: "alert-dialog-cancel", variant: "outline", ...options }));
