import { Check } from "lucide";
import type { Html } from "effect/ui/html";
import type { Checkbox as KitCheckbox } from "effect/ui/kit";
import { cn, type El, Icon, type Parts, type Styled } from "../../lib/ui.ts";

export { Checkbox } from "effect/ui/kit";

/** Pass a `Field`'s `field.control(h.button)` as `element` to name it with the field's label. */
export const CheckboxRoot = <M>(
  h: Html.H<M>,
  checkbox: Parts<typeof KitCheckbox>,
  options: Styled & { readonly element?: El<M, "button"> } = {},
) =>
  checkbox
    .root((options.element ?? (h.button as El<M, "button">)).attr("data-slot", "checkbox").class(cn("peer relative flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input transition-colors outline-none group-has-disabled/field:opacity-50 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground group-has-[:focus-visible]/field-label:data-checked:border-primary dark:data-checked:bg-primary", options.class)))
    .children(
      (checkbox.checked || checkbox.indeterminate) &&
        checkbox
          .indicator(h.span.attr("data-slot", "checkbox-indicator").class("grid place-content-center text-current transition-none [&>svg]:size-3.5"))
          .children(Icon(h, Check)),
    );
