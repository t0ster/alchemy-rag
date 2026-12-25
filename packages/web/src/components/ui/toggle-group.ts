import type { VariantProps } from "class-variance-authority";
import type { Html } from "effect/ui/html";
import type { ToggleGroup as KitToggleGroup } from "effect/ui/kit";
import { cn, type Parts, type Styled } from "../../lib/ui.ts";
import { toggleVariants } from "./toggle.ts";

export { ToggleGroup } from "effect/ui/kit";

type ToggleGroupParts = Parts<typeof KitToggleGroup>;

/** Give the root and its items the same options: there is no context to share them. */
export interface ToggleGroupStyle extends VariantProps<typeof toggleVariants> {
  readonly spacing?: number;
}

export const ToggleGroupRoot = <M>(
  h: Html.H<M>,
  toggleGroup: ToggleGroupParts,
  options: Styled & ToggleGroupStyle = {},
) => {
  const spacing = String(options.spacing ?? 2);
  return toggleGroup.root(
    h.div
      .attrs({
        "data-slot": "toggle-group",
        "data-variant": options.variant ?? undefined,
        "data-size": options.size ?? undefined,
        "data-spacing": spacing,
        "data-orientation": toggleGroup.orientation,
      })
      .style({ "--gap": spacing })
      .class(cn("group/toggle-group flex w-fit flex-row items-center gap-[--spacing(var(--gap))] rounded-lg data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-vertical:flex-col data-vertical:items-stretch", options.class)),
  );
};

export const ToggleGroupItem = <M>(
  h: Html.H<M>,
  toggleGroup: ToggleGroupParts,
  options: Styled & ToggleGroupStyle & { readonly value: string },
) => {
  const { size = "default", spacing = 2, variant = "default" } = options;
  return toggleGroup.item({
    element: h.button
      .attrs({
        "data-slot": "toggle-group-item",
        "data-variant": variant ?? undefined,
        "data-size": size ?? undefined,
        "data-spacing": String(spacing),
      })
      .class(cn("shrink-0 group-data-[spacing=0]/toggle-group:rounded-none group-data-[spacing=0]/toggle-group:px-2 focus:z-10 focus-visible:z-10 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-end]:pr-1.5 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-start]:pl-1.5 group-data-horizontal/toggle-group:data-[spacing=0]:first:rounded-l-lg group-data-vertical/toggle-group:data-[spacing=0]:first:rounded-t-lg group-data-horizontal/toggle-group:data-[spacing=0]:last:rounded-r-lg group-data-vertical/toggle-group:data-[spacing=0]:last:rounded-b-lg group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:border-l-0 group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-l group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t", toggleVariants({ variant, size }), options.class)),
    value: options.value,
  });
};
