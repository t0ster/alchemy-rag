import { cva, type VariantProps } from "class-variance-authority";
import type { Html } from "effect/ui/html";
import { cn, type Styled, styled } from "../../lib/ui.ts";
import { Button, type ButtonOptions } from "./button.ts";
import { Input, type InputOptions } from "./input.ts";
import { Textarea, type TextareaOptions } from "./textarea.ts";

export const InputGroup = styled("div", "input-group", "group/input-group relative flex h-8 w-full min-w-0 items-center rounded-lg border border-input transition-colors outline-none in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>textarea]:h-auto dark:bg-input/30 has-disabled:[&:not(:has([popover]_:disabled))]:bg-input/50 has-disabled:[&:not(:has([popover]_:disabled))]:opacity-50 dark:has-disabled:[&:not(:has([popover]_:disabled))]:bg-input/80 has-[[data-slot=input-group-control]:focus-visible]:[&:not(:has([popover]_[data-slot=input-group-control]:focus-visible))]:border-ring has-[[data-slot=input-group-control]:focus-visible]:[&:not(:has([popover]_[data-slot=input-group-control]:focus-visible))]:ring-3 has-[[data-slot=input-group-control]:focus-visible]:[&:not(:has([popover]_[data-slot=input-group-control]:focus-visible))]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:border-destructive has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-3 has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-destructive/20 dark:has-[[data-slot][aria-invalid=true]]:[&:not(:has([popover]_[data-slot][aria-invalid=true]))]:ring-destructive/40 has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pr-1.5 has-[>[data-align=inline-start]]:[&>input]:pl-1.5", { role: "group" });

const inputGroupAddonVariants = cva("flex h-auto cursor-text items-center justify-center gap-2 py-1.5 text-sm font-medium text-muted-foreground select-none group-data-[disabled=true]/input-group:opacity-50 [&>kbd]:rounded-[calc(var(--radius)-5px)] [&>svg:not([class*='size-'])]:size-4", {
  variants: {
    align: {
      "inline-start": "order-first pl-2 has-[>button]:ml-[-0.3rem] has-[>kbd]:ml-[-0.15rem]",
      "inline-end": "order-last pr-2 has-[>button]:mr-[-0.3rem] has-[>kbd]:mr-[-0.15rem]",
      "block-start": "order-first w-full justify-start px-2.5 pt-2 group-has-[>input]/input-group:pt-2 [.border-b]:pb-2",
      "block-end": "order-last w-full justify-start px-2.5 pb-2 group-has-[>input]/input-group:pb-2 [.border-t]:pt-2",
    },
  },
  defaultVariants: { align: "inline-start" },
});

/** A `<label>`-less addon. Give it `for` to focus the control when it is pressed. */
export const InputGroupAddon = <M>(
  h: Html.H<M>,
  options: Styled & VariantProps<typeof inputGroupAddonVariants> & { readonly for?: string } = {},
) =>
  (options.for === undefined ? h.div : h.label.attr("for", options.for))
    .attrs({
      role: options.for === undefined ? "group" : undefined,
      "data-slot": "input-group-addon",
      "data-align": options.align ?? "inline-start",
    })
    .class(cn(inputGroupAddonVariants({ align: options.align }), options.class));

const inputGroupButtonVariants = cva("flex items-center gap-2 text-sm shadow-none", {
  variants: { size: { xs: "h-6 gap-1 rounded-[calc(var(--radius)-3px)] px-1.5 [&>svg:not([class*='size-'])]:size-3.5", sm: "", "icon-xs": "size-6 rounded-[calc(var(--radius)-3px)] p-0 has-[>svg]:p-0", "icon-sm": "size-8 p-0 has-[>svg]:p-0" } },
  defaultVariants: { size: "xs" },
});

export interface InputGroupButtonOptions<M>
  extends Omit<ButtonOptions<M>, "size">, VariantProps<typeof inputGroupButtonVariants> {}

export const InputGroupButton = <M>(h: Html.H<M>, options: InputGroupButtonOptions<M> = {}) => {
  const { size, ...button } = options;
  return Button(h, {
    ...button,
    variant: options.variant ?? "ghost",
    class: cn(inputGroupButtonVariants({ size }), options.class),
  }).attr("data-size", size ?? "xs");
};

export const InputGroupText = <M>(h: Html.H<M>, options: Styled = {}) => h.span.class(cn("flex items-center gap-2 text-sm text-muted-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4", options.class));

export const InputGroupInput = <M>(h: Html.H<M>, options: InputOptions<M> = {}) =>
  Input(h, { ...options, slot: "input-group-control", class: cn("flex-1 rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent", options.class) });

export const InputGroupTextarea = <M>(h: Html.H<M>, options: TextareaOptions<M> = {}) =>
  Textarea(h, { ...options, slot: "input-group-control", class: cn("flex-1 resize-none rounded-none border-0 bg-transparent py-2 shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent", options.class) });
