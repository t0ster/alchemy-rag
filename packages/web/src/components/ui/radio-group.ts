import type { Html } from "effect/ui/html";
import type { RadioGroup as KitRadioGroup } from "effect/ui/kit";
import { cn, type Parts, type Styled } from "../../lib/ui.ts";

export { RadioGroup } from "effect/ui/kit";

type RadioGroupParts = Parts<typeof KitRadioGroup>;

export const RadioGroupRoot = <M>(h: Html.H<M>, radioGroup: RadioGroupParts, options: Styled = {}) =>
  radioGroup.root(h.div.attr("data-slot", "radio-group").class(cn("grid w-full gap-2", options.class)));

export const RadioGroupItem = <M>(
  h: Html.H<M>,
  radioGroup: RadioGroupParts,
  options: Styled & { readonly value: string; readonly id?: string },
) =>
  radioGroup
    .radio({
      element: h.button
        .attrs({ "data-slot": "radio-group-item", id: options.id })
        .class(cn("group/radio-group-item peer relative flex aspect-square size-4 shrink-0 rounded-full border border-input outline-none group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground group-has-[:focus-visible]/field-label:data-checked:border-primary dark:data-checked:bg-primary", options.class)),
      value: options.value,
    })
    .children(
      radioGroup
        .indicator({
          element: h.span.attr("data-slot", "radio-group-indicator").class("flex size-4 items-center justify-center"),
          value: options.value,
        })
        ?.children(h.span.class("absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-foreground")),
    );
