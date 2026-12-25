import type { Html } from "effect/ui/html";
import { cn, type Styled } from "../../lib/ui.ts";

type TextareaElement<M> = Html.VoidElement<M, never, Html.EventsOf<"textarea">, HTMLTextAreaElement, "textarea">;

export interface TextareaOptions<M> extends Styled {
  readonly slot?: string | undefined;
  readonly element?: TextareaElement<M> | undefined;
  readonly value?: string | undefined;
  readonly placeholder?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly onUpdate?: ((value: string) => M) | undefined;
}

export const Textarea = <M>(h: Html.H<M>, options: TextareaOptions<M> = {}): TextareaElement<M> => {
  const onUpdate = options.onUpdate;
  let element = (options.element ?? (h.textarea as TextareaElement<M>))
    .attrs({ "data-slot": options.slot ?? "textarea", placeholder: options.placeholder })
    .class(cn("flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40", options.class));
  if (options.disabled) element = element.disabled(true);
  if (options.value !== undefined) element = element.value(options.value);
  return onUpdate === undefined ? element : element.on("input", ({ value }) => onUpdate(value));
};
