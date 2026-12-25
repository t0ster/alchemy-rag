import type { Html } from "effect/ui/html";
import type { Field } from "effect/ui/kit";
import { cn, type Parts, type Styled } from "../../lib/ui.ts";
import { Label } from "./label.ts";

/**
 * shadcn's `Form` binds react-hook-form's fields to their labels and messages.
 * Here the kit's `Field` does that and `effect/ui`'s `Validation` checks them.
 */
export { Field as FormField, Form } from "effect/ui/kit";

type FieldParts = Parts<typeof Field>;

export const FormItem = <M>(h: Html.H<M>, field: FieldParts, options: Styled = {}) =>
  field.root(h.div.attr("data-slot", "form-item").class(cn("grid gap-2", options.class)));

export const FormLabel = <M>(h: Html.H<M>, field: FieldParts, options: Styled = {}) =>
  field.label(
    Label(h, { class: cn("data-[error=true]:text-destructive", options.class) }).attrs({
      "data-slot": "form-label",
      "data-error": String(field.invalid),
    }),
  );

export const FormDescription = <M>(h: Html.H<M>, field: FieldParts, options: Styled = {}) =>
  field.description(
    h.p.attr("data-slot", "form-description").class(cn("text-sm text-muted-foreground", options.class)),
  );

export const FormMessage = <M>(h: Html.H<M>, field: FieldParts, options: Styled = {}) =>
  field.error(h.p.attr("data-slot", "form-message").class(cn("text-sm text-destructive", options.class)));
