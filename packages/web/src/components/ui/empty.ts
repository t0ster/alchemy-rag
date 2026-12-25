import { cva, type VariantProps } from "class-variance-authority";
import type { Html } from "effect/ui/html";
import { cn, type Styled, styled } from "../../lib/ui.ts";

export const Empty = styled("div", "empty", "flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-xl border-dashed p-6 text-center text-balance");
export const EmptyHeader = styled("div", "empty-header", "flex max-w-sm flex-col items-center gap-2");

const emptyMediaVariants = cva("mb-2 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0", {
  variants: { variant: { default: "bg-transparent", icon: "flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground [&_svg:not([class*='size-'])]:size-4" } },
  defaultVariants: { variant: "default" },
});

export const EmptyMedia = <M>(h: Html.H<M>, options: Styled & VariantProps<typeof emptyMediaVariants> = {}) =>
  h.div
    .attrs({ "data-slot": "empty-icon", "data-variant": options.variant ?? "default" })
    .class(cn(emptyMediaVariants({ variant: options.variant }), options.class));

export const EmptyTitle = styled("div", "empty-title", "cn-font-heading text-sm font-medium tracking-tight");
export const EmptyDescription = styled("div", "empty-description", "text-sm/relaxed text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary");
export const EmptyContent = styled("div", "empty-content", "flex w-full max-w-sm min-w-0 flex-col items-center gap-2.5 text-sm text-balance");
