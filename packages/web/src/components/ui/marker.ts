import { cva, type VariantProps } from "class-variance-authority";
import type { Html } from "effect/ui/html";
import { type AnyEl, cn, type El, type Styled, styled } from "../../lib/ui.ts";

const markerVariants = cva("group/marker relative flex min-h-4 w-full items-center gap-2 text-left text-sm text-muted-foreground [&_svg:not([class*='size-'])]:size-4 [a]:underline [a]:underline-offset-3 [a]:hover:text-foreground", {
  variants: { variant: { default: "", separator: "before:mr-1 before:h-px before:min-w-0 before:flex-1 before:bg-border after:ml-1 after:h-px after:min-w-0 after:flex-1 after:bg-border", border: "border-b border-border pb-2" } },
});

export const Marker = <M, E extends AnyEl<M> = El<M, "div">>(
  h: Html.H<M>,
  options: Styled & VariantProps<typeof markerVariants> & { readonly element?: E } = {},
): E => {
  const variant = options.variant ?? "default";
  return ((options.element ?? h.div) as E)
    .attrs({ "data-slot": "marker", "data-variant": variant })
    .class(cn(markerVariants({ variant }), options.class));
};

export const MarkerIcon = styled("span", "marker-icon", "size-4 shrink-0 [&_svg:not([class*='size-'])]:size-4", { "aria-hidden": "true" });
export const MarkerContent = styled("span", "marker-content", "min-w-0 wrap-break-word group-data-[variant=separator]/marker:flex-none group-data-[variant=separator]/marker:text-center *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground");
