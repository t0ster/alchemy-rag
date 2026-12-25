import { ChevronDown } from "lucide";
import type { Html } from "effect/ui/html";
import { cn, type El, Icon, type Styled, styled } from "../../lib/ui.ts";

/** The children, chained on the result, go in the `<select>`. */
export const NativeSelect = <M>(
  h: Html.H<M>,
  options: Styled & {
    readonly size?: "sm" | "default";
    readonly element?: El<M, "select">;
    readonly value?: string;
    readonly onUpdate?: (value: string) => M;
  } = {},
) => {
  const { onUpdate, size = "default" } = options;
  let select = (options.element ?? (h.select as El<M, "select">))
    .attrs({ "data-slot": "native-select", "data-size": size })
    .class("h-8 w-full min-w-0 appearance-none rounded-lg border border-input bg-transparent py-1 pr-8 pl-2.5 text-sm transition-colors outline-none select-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[size=sm]:py-0.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40");
  if (options.value !== undefined) select = select.value(options.value);
  if (onUpdate !== undefined) select = select.on("change", ({ value }) => onUpdate(value));
  return select.forward((element) =>
    h.div
      .attrs({ "data-slot": "native-select-wrapper", "data-size": size })
      .class(cn("group/native-select relative w-fit has-[select:disabled]:opacity-50", options.class))
      .children(element, Icon(h, ChevronDown, { class: "pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground select-none" }).attr("data-slot", "native-select-icon")),
  );
};

export const NativeSelectOption = styled("option", "native-select-option", "bg-[Canvas] text-[CanvasText]");
export const NativeSelectOptGroup = styled("optgroup", "native-select-optgroup", "bg-[Canvas] text-[CanvasText]");
