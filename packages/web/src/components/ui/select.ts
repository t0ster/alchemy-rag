import { Check, ChevronDown, ChevronUp } from "lucide";
import type { Html } from "effect/ui/html";
import type { Select as KitSelect } from "effect/ui/kit";
import { cn, type El, Icon, type Parts, type Styled } from "../../lib/ui.ts";

export { Select } from "effect/ui/kit";

type SelectParts = Parts<typeof KitSelect>;

/** shadcn's defaults for `SelectContent`. The kit takes them on the root. */
export const selectProps = {
  side: "bottom",
  align: "center",
  sideOffset: 4,
  alignItemWithTrigger: true,
} as const;

export const SelectGroup = <M>(
  h: Html.H<M>,
  select: SelectParts,
  options: Styled & { readonly group: string },
) =>
  select.group({
    element: h.div.attr("data-slot", "select-group").class(cn("scroll-my-1 p-1", options.class)),
    group: options.group,
  });

export const SelectValue = <M>(h: Html.H<M>, select: SelectParts, options: Styled = {}) =>
  select.value(h.span.attr("data-slot", "select-value").class(cn("flex flex-1 text-left", options.class)));

export const SelectTrigger = <M>(
  h: Html.H<M>,
  select: SelectParts,
  options: Styled & { readonly size?: "sm" | "default"; readonly element?: El<M, "button"> } = {},
) =>
  select
    .trigger(
      (options.element ?? (h.button as El<M, "button">))
        .attrs({ "data-slot": "select-trigger", "data-size": options.size ?? "default" })
        .class(cn("flex w-fit items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4", options.class)),
    )
    .forward((trigger) =>
      trigger.children(select.icon(h.span.class("contents")).children(Icon(h, ChevronDown, { class: "pointer-events-none size-4 text-muted-foreground" }))),
    );

export const SelectContent = <M>(h: Html.H<M>, select: SelectParts, options: Styled = {}) =>
  select.list(h.div).forward((list) =>
    select.positioner(h.div.class("isolate z-50")).children(
      select
        .popup(
          h.div
            .attrs({ "data-slot": "select-content", "data-align-trigger": String(select.alignedWithTrigger) })
            .class(cn("cn-menu-target cn-menu-translucent relative isolate z-50 max-h-(--available-height) w-(--anchor-width) min-w-36 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", options.class)),
        )
        .children(SelectScrollUpButton(h, select), list, SelectScrollDownButton(h, select)),
    ),
  );

export const SelectLabel = <M>(
  h: Html.H<M>,
  select: SelectParts,
  options: Styled & { readonly group: string },
) =>
  select.groupLabel({
    element: h.div.attr("data-slot", "select-label").class(cn("px-1.5 py-1 text-xs text-muted-foreground", options.class)),
    group: options.group,
  });

export const SelectItem = <M>(
  h: Html.H<M>,
  select: SelectParts,
  options: Styled & { readonly value: string },
) =>
  select.itemText(h.div.class("flex flex-1 shrink-0 gap-2 whitespace-nowrap")).forward((text) =>
    select
      .item({
        element: h.div.attr("data-slot", "select-item").class(cn("relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground not-data-[variant=destructive]:data-highlighted:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2", options.class)),
        value: options.value,
      })
      .children(
        text,
        select
          .itemIndicator({ element: h.span.class("pointer-events-none absolute right-2 flex size-4 items-center justify-center"), value: options.value })
          ?.children(Icon(h, Check, { class: "pointer-events-none" })),
      ),
  );

export const SelectSeparator = <M>(h: Html.H<M>, select: SelectParts, options: Styled = {}) =>
  select.separator(h.div.attr("data-slot", "select-separator").class(cn("pointer-events-none -mx-1 my-1 h-px bg-border", options.class)));

export const SelectScrollUpButton = <M>(h: Html.H<M>, select: SelectParts, options: Styled = {}) =>
  select
    .scrollUpArrow({ element: h.div.attr("data-slot", "select-scroll-up-button").class(cn("top-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4", options.class)) })
    ?.children(Icon(h, ChevronUp));

export const SelectScrollDownButton = <M>(h: Html.H<M>, select: SelectParts, options: Styled = {}) =>
  select
    .scrollDownArrow({ element: h.div.attr("data-slot", "select-scroll-down-button").class(cn("bottom-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4", options.class)) })
    ?.children(Icon(h, ChevronDown));
