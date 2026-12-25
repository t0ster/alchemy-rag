import { cva, type VariantProps } from "class-variance-authority";
import type { Html } from "effect/ui/html";
import { type AnyEl, cn, type El, type Styled } from "../../lib/ui.ts";
import { Separator } from "./separator.ts";

export const buttonGroupVariants = cva("flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 has-[>[data-slot=button-group]]:gap-2 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-lg [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1", {
  variants: { orientation: { horizontal: "*:data-slot:rounded-r-none [&>[data-slot]:not(:has(~[data-slot]))]:rounded-r-lg! [&>[data-slot]~[data-slot]]:rounded-l-none [&>[data-slot]~[data-slot]]:border-l-0", vertical: "flex-col *:data-slot:rounded-b-none [&>[data-slot]:not(:has(~[data-slot]))]:rounded-b-lg! [&>[data-slot]~[data-slot]]:rounded-t-none [&>[data-slot]~[data-slot]]:border-t-0" } },
  defaultVariants: { orientation: "horizontal" },
});

export const ButtonGroup = <M>(h: Html.H<M>, options: Styled & VariantProps<typeof buttonGroupVariants> = {}) =>
  h.div
    .attrs({
      role: "group",
      "data-slot": "button-group",
      "data-orientation": options.orientation ?? undefined,
    })
    .class(cn(buttonGroupVariants({ orientation: options.orientation }), options.class));

export const ButtonGroupText = <M, E extends AnyEl<M> = El<M, "div">>(
  h: Html.H<M>,
  options: Styled & { readonly element?: E } = {},
): E => ((options.element ?? h.div) as E).attr("data-slot", "button-group-text").class(cn("flex items-center gap-2 rounded-lg border bg-muted px-2.5 text-sm font-medium [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4", options.class));

export const ButtonGroupSeparator = <M>(
  h: Html.H<M>,
  options: Styled & { readonly orientation?: "horizontal" | "vertical" } = {},
) =>
  Separator(h, {
    slot: "button-group-separator",
    orientation: options.orientation ?? "vertical",
    class: cn("relative self-stretch bg-input data-horizontal:mx-px data-horizontal:w-auto data-vertical:my-px data-vertical:h-auto", options.class),
  });
