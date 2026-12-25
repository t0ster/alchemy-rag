import type { Html } from "effect/ui/html";
import { Input as KitInput } from "effect/ui/kit";
import { cn, type Styled } from "../../lib/ui.ts";

type InputElement<M> = Html.VoidElement<M, never, Html.EventsOf<"input">, HTMLInputElement, "input">;

export const inputClass = "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

export interface InputOptions<M> extends Styled {
  readonly slot?: string | undefined;
  /** A `Field`'s `field.control(h.input)`, for example. */
  readonly element?: InputElement<M> | undefined;
  readonly type?: string | undefined;
  readonly value?: string | undefined;
  readonly placeholder?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly onUpdate?: ((value: string) => M) | undefined;
}

/** With a `value` the caller owns the text. Without one the browser keeps it. */
export const Input = <M>(h: Html.H<M>, options: InputOptions<M> = {}): InputElement<M> => {
  const element = (options.element ?? (h.input as InputElement<M>))
    .attrs({
      "data-slot": options.slot ?? "input",
      type: options.type,
      placeholder: options.placeholder,
    })
    .class(cn(inputClass, options.class));
  if (options.value === undefined) return options.disabled ? element.disabled(true) : element;
  return KitInput(h, {
    element,
    props: { value: options.value, disabled: options.disabled },
    onUpdate: ({ value }) => options.onUpdate?.(value),
  });
};
