import { cva, type VariantProps } from "class-variance-authority";
import type { Html } from "effect/ui/html";
import { type AnyEl, cn, type El, type Styled, styled } from "../../lib/ui.ts";
import { Separator } from "./separator.ts";

export const ItemGroup = styled("div", "item-group", "group/item-group flex w-full flex-col gap-4 has-data-[size=sm]:gap-2.5 has-data-[size=xs]:gap-2", { role: "list" });

export const ItemSeparator = <M>(h: Html.H<M>, options: Styled = {}) =>
  Separator(h, { slot: "item-separator", class: cn("my-2", options.class) });

const itemVariants = cva("group/item flex w-full flex-wrap items-center rounded-lg border text-sm transition-colors duration-100 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [a]:transition-colors [a]:hover:bg-muted", {
  variants: {
    variant: { default: "border-transparent", outline: "border-border", muted: "border-transparent bg-muted/50" },
    size: { default: "gap-2.5 px-3 py-2.5", sm: "gap-2.5 px-3 py-2.5", xs: "gap-2 px-2.5 py-2 in-data-[slot=dropdown-menu-content]:p-0 in-data-[slot=menu-content]:p-0" },
  },
  defaultVariants: { variant: "default", size: "default" },
});

export const Item = <M, E extends AnyEl<M> = El<M, "div">>(
  h: Html.H<M>,
  options: Styled & VariantProps<typeof itemVariants> & { readonly element?: E } = {},
): E => {
  const { size = "default", variant = "default" } = options;
  return ((options.element ?? h.div) as E)
    .attrs({ "data-slot": "item", "data-variant": variant ?? undefined, "data-size": size ?? undefined })
    .class(cn(itemVariants({ variant, size }), options.class));
};

const itemMediaVariants = cva("flex shrink-0 items-center justify-center gap-2 group-has-data-[slot=item-description]/item:translate-y-0.5 group-has-data-[slot=item-description]/item:self-start [&_svg]:pointer-events-none", {
  variants: { variant: { default: "bg-transparent", icon: "[&_svg:not([class*='size-'])]:size-4", image: "size-10 overflow-hidden rounded-sm group-data-[size=sm]/item:size-8 group-data-[size=xs]/item:size-6 [&_img]:size-full [&_img]:object-cover" } },
  defaultVariants: { variant: "default" },
});

export const ItemMedia = <M>(h: Html.H<M>, options: Styled & VariantProps<typeof itemMediaVariants> = {}) =>
  h.div
    .attrs({ "data-slot": "item-media", "data-variant": options.variant ?? "default" })
    .class(cn(itemMediaVariants({ variant: options.variant }), options.class));

export const ItemContent = styled("div", "item-content", "flex flex-1 flex-col gap-1 group-data-[size=xs]/item:gap-0 [&+[data-slot=item-content]]:flex-none");
export const ItemTitle = styled("div", "item-title", "line-clamp-1 flex w-fit items-center gap-2 text-sm leading-snug font-medium underline-offset-4");
export const ItemDescription = styled("p", "item-description", "line-clamp-2 text-left text-sm leading-normal font-normal text-muted-foreground group-data-[size=xs]/item:text-xs [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary");
export const ItemActions = styled("div", "item-actions", "flex items-center gap-2");
export const ItemHeader = styled("div", "item-header", "flex basis-full items-center justify-between gap-2");
export const ItemFooter = styled("div", "item-footer", "flex basis-full items-center justify-between gap-2");
