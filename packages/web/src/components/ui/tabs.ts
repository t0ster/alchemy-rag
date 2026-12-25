import { cva, type VariantProps } from "class-variance-authority";
import type { Html } from "effect/ui/html";
import type { Tabs as KitTabs } from "effect/ui/kit";
import { cn, type Parts, type Styled } from "../../lib/ui.ts";

export { Tabs } from "effect/ui/kit";

type TabsParts = Parts<typeof KitTabs>;

export const TabsRoot = <M>(h: Html.H<M>, tabs: TabsParts, options: Styled = {}) =>
  tabs.root(
    h.div.attrs({ "data-slot": "tabs", "data-orientation": tabs.orientation }).class(cn("group/tabs flex gap-2 data-horizontal:flex-col", options.class)),
  );

export const tabsListVariants = cva("group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-horizontal/tabs:h-8 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none", {
  variants: { variant: { default: "bg-muted", line: "gap-1 bg-transparent" } },
  defaultVariants: { variant: "default" },
});

export const TabsList = <M>(
  h: Html.H<M>,
  tabs: TabsParts,
  options: Styled & VariantProps<typeof tabsListVariants> = {},
) =>
  tabs.list(
    h.div
      .attrs({ "data-slot": "tabs-list", "data-variant": options.variant ?? "default" })
      .class(cn(tabsListVariants({ variant: options.variant }), options.class)),
  );

export const TabsTrigger = <M>(
  h: Html.H<M>,
  tabs: TabsParts,
  options: Styled & { readonly value: string },
) =>
  tabs.tab({
    element: h.button
      .attr("data-slot", "tabs-trigger")
      .class(cn("relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=default]/tabs-list:data-active:shadow-sm group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4", "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent", "data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground", "after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:bottom-[-5px] group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100", options.class)),
    value: options.value,
  });

export const TabsContent = <M>(
  h: Html.H<M>,
  tabs: TabsParts,
  options: Styled & { readonly value: string },
) =>
  tabs.panel({
    element: h.div.attr("data-slot", "tabs-content").class(cn("flex-1 text-sm outline-none", options.class)),
    value: options.value,
  });
