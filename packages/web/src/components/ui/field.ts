import { cva, type VariantProps } from "class-variance-authority";
import type { Html } from "effect/ui/html";
import { cn, type Styled, styled } from "../../lib/ui.ts";
import { Label } from "./label.ts";
import { Separator } from "./separator.ts";

export const FieldSet = styled("fieldset", "field-set", "flex flex-col gap-4 has-[>[data-slot=checkbox-group]]:gap-3 has-[>[data-slot=radio-group]]:gap-3");

export const FieldLegend = <M>(
  h: Html.H<M>,
  options: Styled & { readonly variant?: "legend" | "label" } = {},
) =>
  h.legend
    .attrs({ "data-slot": "field-legend", "data-variant": options.variant ?? "legend" })
    .class(cn("mb-1.5 font-medium data-[variant=label]:text-sm data-[variant=legend]:text-base", options.class));

export const FieldGroup = styled("div", "field-group", "group/field-group @container/field-group flex w-full flex-col gap-5 data-[slot=checkbox-group]:gap-3 *:data-[slot=field-group]:gap-4");

const fieldVariants = cva("group/field flex w-full gap-2 data-[invalid=true]:text-destructive", {
  variants: { orientation: { vertical: "flex-col *:w-full [&>.sr-only]:w-auto", horizontal: "flex-row items-center has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px", responsive: "flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto @md/field-group:has-[>[data-slot=field-content]]:[&>[role=checkbox],[role=radio]]:mt-px" } },
  defaultVariants: { orientation: "vertical" },
});

export const Field = <M>(
  h: Html.H<M>,
  options: Styled &
    VariantProps<typeof fieldVariants> & { readonly invalid?: boolean; readonly disabled?: boolean } = {},
) =>
  h.div
    .attrs({
      role: "group",
      "data-slot": "field",
      "data-orientation": options.orientation ?? "vertical",
      "data-invalid": options.invalid ? "true" : undefined,
      "data-disabled": options.disabled ? "true" : undefined,
    })
    .class(cn(fieldVariants({ orientation: options.orientation }), options.class));

export const FieldContent = styled("div", "field-content", "group/field-content flex flex-1 flex-col gap-0.5 leading-snug");

export const FieldLabel = <M>(h: Html.H<M>, options: Styled & { readonly for?: string } = {}) =>
  Label(h, { class: cn("group/field-label peer/field-label flex w-fit gap-2 leading-snug group-data-[disabled=true]/field:opacity-50 has-data-checked:border-primary/30 has-data-checked:bg-primary/5 has-[>[data-slot=field]]:rounded-lg has-[>[data-slot=field]]:border has-[>[data-slot=field]]:not-has-[:disabled,[data-disabled]]:hover:bg-muted/50 has-[>[data-slot=field]]:has-[:focus-visible]:border-ring has-[>[data-slot=field]]:has-[:focus-visible]:ring-3 has-[>[data-slot=field]]:has-[:focus-visible]:ring-ring/50 *:data-[slot=field]:p-2.5 dark:has-data-checked:border-primary/20 dark:has-data-checked:bg-primary/10", "has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col", options.class) }).attrs({ "data-slot": "field-label", for: options.for });

export const FieldTitle = styled("div", "field-label", "flex w-fit items-center gap-2 text-sm font-medium group-data-[disabled=true]/field:opacity-50");
export const FieldDescription = styled("p", "field-description", cn("text-left text-sm leading-normal font-normal text-muted-foreground group-has-data-horizontal/field:text-balance [[data-variant=legend]+&]:-mt-1.5", "last:mt-0 nth-last-2:-mt-1", "[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary"));

/** With `text`, the text sits on the line. */
export const FieldSeparator = <M>(h: Html.H<M>, options: Styled & { readonly text?: string } = {}) =>
  h.div
    .attrs({ "data-slot": "field-separator", "data-content": String(options.text !== undefined) })
    .class(cn("relative -my-2 h-5 text-sm group-data-[variant=outline]/field-group:-mb-2", options.class))
    .children(
      Separator(h, { class: "absolute inset-0 top-1/2" }),
      options.text !== undefined &&
        h.span.class("relative mx-auto block w-fit bg-background px-2 text-muted-foreground").attr("data-slot", "field-separator-content").children(options.text),
    );

/** Nothing for no errors, the message for one, a list for several. */
export const FieldError = <M>(
  h: Html.H<M>,
  options: Styled & { readonly errors: ReadonlyArray<string>; readonly id?: string },
) => {
  const errors = [...new Set(options.errors)];
  return errors.length === 0
    ? undefined
    : h.div
        .attrs({ role: "alert", "data-slot": "field-error", id: options.id })
        .class(cn("text-sm font-normal text-destructive", options.class))
        .children(errors.length === 1 ? errors[0] : h.ul.class("ml-4 flex list-disc flex-col gap-1").children(errors.map((error) => h.li(error))));
};
