import type { Html } from "effect/ui/html";
import { Switch as KitSwitch, type SwitchProps } from "effect/ui/kit";
import { cn, type El, type Styled } from "../../lib/ui.ts";

/** Pass a `Field`'s `field.control(h.button)` as `element` to name it with the field's label. */
export const Switch = <M>(
  h: Html.H<M>,
  options: Styled &
    SwitchProps & {
      readonly size?: "sm" | "default";
      readonly element?: El<M, "button">;
      readonly onToggle?: (checked: boolean) => M;
    },
) => {
  const { class: className, element, onToggle, size, ...props } = options;
  return KitSwitch(h, {
    props,
    onToggle: ({ checked }) => onToggle?.(checked),
    view: (parts) =>
      parts
        .root(
          (element ?? (h.button as El<M, "button">))
            .attrs({ "data-slot": "switch", "data-size": size ?? "default" })
            .class(cn("peer group/switch relative inline-flex shrink-0 items-center rounded-full border border-transparent transition-all outline-none group-has-[:focus-visible]/field-label:border-transparent group-has-[:focus-visible]/field-label:ring-0 after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=default]:h-[18.4px] data-[size=default]:w-[32px] data-[size=sm]:h-[14px] data-[size=sm]:w-[24px] dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:bg-primary data-unchecked:bg-input dark:data-unchecked:bg-input/80 data-disabled:cursor-not-allowed data-disabled:opacity-50", className)),
        )
        .children(parts.thumb(h.span.attr("data-slot", "switch-thumb").class("pointer-events-none block rounded-full bg-background ring-0 transition-transform group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:translate-x-[calc(100%-2px)] dark:data-checked:bg-primary-foreground group-data-[size=default]/switch:data-unchecked:translate-x-0 group-data-[size=sm]/switch:data-unchecked:translate-x-0 dark:data-unchecked:bg-foreground"))),
  });
};
