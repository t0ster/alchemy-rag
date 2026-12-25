import { cva, type VariantProps } from "class-variance-authority";
import type { Html } from "effect/ui/html";
import { type AnyEl, cn, type El, type Styled, styled } from "../../lib/ui.ts";
import { Button, type ButtonOptions } from "./button.ts";

const attachmentVariants = cva("group/attachment relative flex w-fit max-w-full min-w-0 shrink-0 flex-wrap rounded-xl border bg-card text-card-foreground transition-colors focus-within:ring-1 focus-within:ring-ring/50 has-[>a,>button]:hover:bg-muted/50 data-[state=error]:border-destructive/30 data-[state=idle]:border-dashed", {
  variants: {
    size: { default: "gap-2 text-sm has-data-[slot=attachment-content]:px-2.5 has-data-[slot=attachment-content]:py-2 has-data-[slot=attachment-media]:p-2", sm: "gap-2.5 text-xs has-data-[slot=attachment-content]:px-2 has-data-[slot=attachment-content]:py-1.5 has-data-[slot=attachment-media]:p-1.5", xs: "gap-1.5 rounded-lg text-xs has-data-[slot=attachment-content]:px-1.5 has-data-[slot=attachment-content]:py-1 has-data-[slot=attachment-media]:p-1" },
    orientation: { horizontal: "min-w-40 items-center", vertical: "w-24 flex-col has-data-[slot=attachment-content]:w-30" },
  },
});

export const Attachment = <M>(
  h: Html.H<M>,
  options: Styled &
    VariantProps<typeof attachmentVariants> & {
      readonly state?: "idle" | "uploading" | "processing" | "error" | "done";
    } = {},
) => {
  const size = options.size ?? "default";
  const orientation = options.orientation ?? "horizontal";
  return h.div
    .attrs({
      "data-slot": "attachment",
      "data-state": options.state ?? "done",
      "data-size": size,
      "data-orientation": orientation,
    })
    .class(cn(attachmentVariants({ size, orientation }), options.class));
};

const attachmentMediaVariants = cva("relative flex aspect-square w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-foreground group-data-[orientation=vertical]/attachment:w-full group-data-[size=sm]/attachment:w-8 group-data-[size=xs]/attachment:w-7 group-data-[size=xs]/attachment:rounded-md group-data-[state=error]/attachment:bg-destructive/10 group-data-[state=error]/attachment:text-destructive group-data-[orientation=vertical]/attachment:*:data-[slot=spinner]:size-6! [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 group-data-[orientation=vertical]/attachment:[&_svg:not([class*='size-'])]:size-6 group-data-[size=xs]/attachment:[&_svg:not([class*='size-'])]:size-3.5", {
  variants: { variant: { icon: "", image: "opacity-60 group-data-[state=done]/attachment:opacity-100 group-data-[state=idle]/attachment:opacity-100 *:[img]:aspect-square *:[img]:w-full *:[img]:object-cover" } },
  defaultVariants: { variant: "icon" },
});

export const AttachmentMedia = <M>(
  h: Html.H<M>,
  options: Styled & VariantProps<typeof attachmentMediaVariants> = {},
) =>
  h.div
    .attrs({ "data-slot": "attachment-media", "data-variant": options.variant ?? "icon" })
    .class(cn(attachmentMediaVariants({ variant: options.variant }), options.class));

export const AttachmentContent = styled("div", "attachment-content", "max-w-full min-w-0 flex-1 leading-tight group-data-[orientation=vertical]/attachment:px-1");
export const AttachmentTitle = styled("span", "attachment-title", "block max-w-full min-w-0 truncate font-medium group-data-[state=processing]/attachment:shimmer group-data-[state=uploading]/attachment:shimmer");
export const AttachmentDescription = styled("span", "attachment-description", cn("mt-0.5 block min-w-0 truncate text-xs text-muted-foreground group-data-[state=error]/attachment:text-destructive/80", "max-w-full"));
export const AttachmentActions = styled("div", "attachment-actions", "relative z-20 flex shrink-0 items-center group-data-[orientation=vertical]/attachment:absolute group-data-[orientation=vertical]/attachment:top-3 group-data-[orientation=vertical]/attachment:right-3 group-data-[orientation=vertical]/attachment:gap-1");

export const AttachmentAction = <M>(h: Html.H<M>, options: ButtonOptions<M> = {}) =>
  Button(h, { slot: "attachment-action", ...options, variant: options.variant ?? "ghost", size: options.size ?? "icon-xs" });

export const AttachmentTrigger = <M, E extends AnyEl<M> = El<M, "button">>(
  h: Html.H<M>,
  options: Styled & { readonly element?: E } = {},
): E =>
  ((options.element ?? h.button.attr("type", "button")) as E)
    .attr("data-slot", "attachment-trigger")
    .class(cn("absolute inset-0 z-10 outline-none", options.class));

export const AttachmentGroup = styled("div", "attachment-group", "flex min-w-0 scroll-fade-x snap-x snap-mandatory scroll-px-1 scrollbar-none gap-3 overflow-x-auto overscroll-x-contain py-1 *:data-[slot=attachment]:flex-none *:data-[slot=attachment]:snap-start");
