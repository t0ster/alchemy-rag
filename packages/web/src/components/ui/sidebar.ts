import type { Texts } from "@lad2/texts/texts";
import { cva, type VariantProps } from "class-variance-authority";
import { Effect, Queue, Schema, Stream } from "effect";
import { Mount, type View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { PanelLeft } from "lucide";
import { type AnyEl, cn, type El, Icon, type Styled, styled } from "./lib/ui.ts";
import { Button, type ButtonOptions } from "./button.ts";
import { Input, type InputOptions } from "./input.ts";
import { Separator } from "./separator.ts";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "./sheet.ts";
import { Skeleton } from "./skeleton.ts";
import { Tooltip, TooltipContent, tooltipProps } from "./tooltip.ts";

const SIDEBAR_COOKIE_NAME = "sidebar_state";
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const SIDEBAR_WIDTH = "16rem";
const SIDEBAR_WIDTH_MOBILE = "18rem";
const SIDEBAR_WIDTH_ICON = "3rem";
const SIDEBAR_KEYBOARD_SHORTCUT = "b";

export const SidebarState = Schema.Struct({
  open: Schema.Boolean,
  openMobile: Schema.Boolean,
  isMobile: Schema.Boolean,
  /** The menu button whose tooltip shows. */
  tooltip: Schema.NullOr(Schema.String),
});
export type SidebarState = typeof SidebarState.Type;

export const sidebarStart: SidebarState = { open: true, openMobile: false, isMobile: false, tooltip: null };

/** The caller keeps the state and passes the same control to every part that needs it. */
export interface SidebarControl<M> {
  readonly state: SidebarState;
  readonly onChange: (state: SidebarState) => M;
}

export const toggleSidebar = (state: SidebarState): SidebarState =>
  state.isMobile ? { ...state, openMobile: !state.openMobile } : { ...state, open: !state.open };

const SidebarSignal = Schema.Union([Schema.Literal("toggle"), Schema.Struct({ isMobile: Schema.Boolean })]);

/** The `useIsMobile` hook, the keyboard shortcut and the cookie. */
const FollowPage = Mount.makeStream(
  "FollowPage",
  { args: { open: Schema.Boolean } },
  (_: HTMLElement, { open }, changes) =>
    Stream.callback<typeof SidebarSignal.Type>(
      Effect.fnUntraced(function* (queue) {
        yield* Effect.acquireRelease(
          Effect.sync(() => {
            const controller = new AbortController();
            const options = { signal: controller.signal };
            const mobile = matchMedia("(max-width: 767px)");
            mobile.addEventListener("change", () => Queue.offerUnsafe(queue, { isMobile: mobile.matches }), options);
            if (mobile.matches) Queue.offerUnsafe(queue, { isMobile: true });
            addEventListener(
              "keydown",
              (event) => {
                if (event.key !== SIDEBAR_KEYBOARD_SHORTCUT || !(event.metaKey || event.ctrlKey)) return;
                event.preventDefault();
                Queue.offerUnsafe(queue, "toggle");
              },
              options,
            );
            return controller;
          }),
          (controller) => Effect.sync(() => controller.abort()),
        );
        let saved = open;
        yield* Stream.runForEach(changes, (next) =>
          Effect.sync(() => {
            if (next.open === saved) return;
            saved = next.open;
            document.cookie = `${SIDEBAR_COOKIE_NAME}=${saved}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
          }),
        ).pipe(Effect.forkScoped);
      }),
    ),
);

export const SidebarProvider = <M>(h: Html.H<M>, sidebar: SidebarControl<M>, options: Styled = {}) =>
  h.div
    .attr("data-slot", "sidebar-wrapper")
    .style({ "--sidebar-width": SIDEBAR_WIDTH, "--sidebar-width-icon": SIDEBAR_WIDTH_ICON })
    .class(cn("group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar", options.class))
    .onMount(
      FollowPage({ open: sidebar.state.open }).pipe(
        Mount.map((signal) =>
          sidebar.onChange(
            signal === "toggle"
              ? toggleSidebar(sidebar.state)
              : { ...sidebar.state, isMobile: signal.isMobile, openMobile: false },
          ),
        ),
      ),
    );

/** The children, chained on the result, go in the panel: a sheet on a phone. */
export const Sidebar = <M>(
  h: Html.H<M>,
  sidebar: SidebarControl<M>,
  options: Styled & {
    /** The texts, in the page's language. */
    readonly t: Texts;
    readonly side?: "left" | "right";
    readonly variant?: "sidebar" | "floating" | "inset";
    readonly collapsible?: "offcanvas" | "icon" | "none";
  },
) => {
  const { collapsible = "offcanvas", side = "left", t, variant = "sidebar" } = options;
  const { isMobile, open, openMobile } = sidebar.state;
  if (collapsible === "none") {
    return h.div.attr("data-slot", "sidebar").class(cn("flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground", options.class)).forward((panel) => h.div.class("contents").children(panel));
  }
  if (isMobile) {
    const setOpen = (openMobile: boolean) => sidebar.onChange({ ...sidebar.state, openMobile });
    return h.div.class("flex h-full w-full flex-col").forward((panel) =>
      h.div.class("contents").children(
        Sheet(h, {
          key: "sidebar-sheet",
          props: { open: openMobile },
          onEmit: { RequestedOpen: () => setOpen(true), RequestedClose: () => setOpen(false), Settled: () => undefined },
          view: (sheet) =>
            h.div.class("contents").children(SheetContent(h, sheet, { side, class: "w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden" })
              ?.attrs({ "data-sidebar": "sidebar", "data-slot": "sidebar", "data-mobile": "true" })
              .style({ "--sidebar-width": SIDEBAR_WIDTH_MOBILE })
              .children(
                SheetHeader(h, { class: "sr-only" }).children(
                  SheetTitle(h, sheet).children(t("ui.sidebar.title")),
                  SheetDescription(h, sheet).children(t("ui.sidebar.description")),
                ),
                panel,
              )),
        }),
      ),
    );
  }
  const padded = variant === "floating" || variant === "inset";
  return h.div
    .attrs({ "data-sidebar": "sidebar", "data-slot": "sidebar-inner" })
    .class("flex size-full flex-col bg-sidebar group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:shadow-sm group-data-[variant=floating]:ring-1 group-data-[variant=floating]:ring-sidebar-border")
    .forward((panel) =>
      h.div
        .class("group peer hidden text-sidebar-foreground md:block")
        .attrs({
          "data-state": open ? "expanded" : "collapsed",
          inert: !open && collapsible === "offcanvas" ? "" : undefined,
          "data-collapsible": open ? "" : collapsible,
          "data-variant": variant,
          "data-side": side,
          "data-slot": "sidebar",
        })
        .children(
          h.div
            .attr("data-slot", "sidebar-gap")
            .class(cn("relative w-(--sidebar-width) bg-transparent transition-[width] duration-200 ease-linear", "group-data-[collapsible=offcanvas]:w-0", "group-data-[side=right]:rotate-180", padded ? "group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]" : "group-data-[collapsible=icon]:w-(--sidebar-width-icon)")),
          h.div
            .attrs({ "data-slot": "sidebar-container", "data-side": side })
            .class(cn("fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-200 ease-linear data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)] md:flex", padded ? "p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]" : "group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-r group-data-[side=right]:border-l", options.class))
            .children(panel),
        ),
    );
};

export const SidebarTrigger = <M>(h: Html.H<M>, sidebar: SidebarControl<M>, options: ButtonOptions<M> & { readonly t: Texts }) => {
  const { t, ...button } = options;
  return Button(h, {
    slot: "sidebar-trigger",
    variant: "ghost",
    size: "icon-sm",
    ...button,
    onPress: sidebar.onChange(toggleSidebar(sidebar.state)),
  })
    .attr("data-sidebar", "trigger")
    .children(Icon(h, PanelLeft, { class: "rtl:rotate-180" }), h.span.class("sr-only").children(t("ui.sidebar.toggle")));
};

export const SidebarRail = <M>(h: Html.H<M>, sidebar: SidebarControl<M>, options: Styled = {}) =>
  h.button
    .attrs({
      type: "button",
      "data-sidebar": "rail",
      "data-slot": "sidebar-rail",
      "aria-label": "Toggle Sidebar",
      tabindex: "-1",
      title: "Toggle Sidebar",
    })
    .on("click", sidebar.onChange(toggleSidebar(sidebar.state)))
    .class(cn("absolute inset-y-0 z-20 hidden w-4 transition-all ease-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] hover:after:bg-sidebar-border sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2", "in-data-[side=left]:cursor-w-resize in-data-[side=right]:cursor-e-resize", "[[data-side=left][data-state=collapsed]_&]:cursor-e-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize", "group-data-[collapsible=offcanvas]:translate-x-0 group-data-[collapsible=offcanvas]:after:left-full hover:group-data-[collapsible=offcanvas]:bg-sidebar", "[[data-side=left][data-collapsible=offcanvas]_&]:-right-2", "[[data-side=right][data-collapsible=offcanvas]_&]:-left-2", options.class));

export const SidebarInset = styled("main", "sidebar-inset", "relative flex w-full flex-1 flex-col bg-background md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2");

export const SidebarInput = <M>(h: Html.H<M>, options: InputOptions<M> = {}) =>
  Input(h, { ...options, slot: "sidebar-input", class: cn("h-8 w-full bg-background shadow-none", options.class) }).attr("data-sidebar", "input");

export const SidebarHeader = styled("div", "sidebar-header", "flex flex-col gap-2 p-2", { "data-sidebar": "header" });
export const SidebarFooter = styled("div", "sidebar-footer", "flex flex-col gap-2 p-2", { "data-sidebar": "footer" });

export const SidebarSeparator = <M>(h: Html.H<M>, options: Styled = {}) =>
  Separator(h, { slot: "sidebar-separator", class: cn("mx-2 w-auto bg-sidebar-border", options.class) }).attr("data-sidebar", "separator");

export const SidebarContent = styled("div", "sidebar-content", "no-scrollbar flex min-h-0 flex-1 flex-col gap-0 overflow-auto group-data-[collapsible=icon]:overflow-hidden", { "data-sidebar": "content" });
export const SidebarGroup = styled("div", "sidebar-group", "relative flex w-full min-w-0 flex-col p-2", { "data-sidebar": "group" });

const rendered =
  <K extends "div" | "button" | "a">(tag: K, slot: string, name: string, base: string) =>
  <M, E extends AnyEl<M> = El<M, K>>(h: Html.H<M>, options: Styled & { readonly element?: E } = {}): E =>
    ((options.element ?? h[tag]) as E)
      .attrs({ "data-slot": slot, "data-sidebar": name })
      .class(cn(base, options.class));

export const SidebarGroupLabel = rendered("div", "sidebar-group-label", "group-label", "flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-200 ease-linear group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0");
export const SidebarGroupAction = rendered("button", "sidebar-group-action", "group-action", "absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0");
export const SidebarGroupContent = styled("div", "sidebar-group-content", "w-full text-sm", {
  "data-sidebar": "group-content",
});
export const SidebarMenu = styled("ul", "sidebar-menu", "flex w-full min-w-0 flex-col gap-0", { "data-sidebar": "menu" });
export const SidebarMenuItem = styled("li", "sidebar-menu-item", "group/menu-item relative", { "data-sidebar": "menu-item" });

const sidebarMenuButtonVariants = cva("peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-has-data-[sidebar=menu-action]/menu-item:pr-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-open:hover:bg-sidebar-accent data-open:hover:text-sidebar-accent-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate", {
  variants: {
    variant: { default: "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground", outline: "bg-background shadow-[0_0_0_1px_var(--sidebar-border)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_var(--sidebar-accent)]" },
    size: { default: "h-8 text-sm", sm: "h-7 text-xs", lg: "h-12 text-sm group-data-[collapsible=icon]:p-0!" },
  },
  defaultVariants: { variant: "default", size: "default" },
});

export interface SidebarMenuButtonOptions<E> extends Styled, VariantProps<typeof sidebarMenuButtonVariants> {
  readonly element?: E;
  readonly isActive?: boolean;
}

export const SidebarMenuButton = <M, E extends AnyEl<M> = El<M, "button">>(
  h: Html.H<M>,
  options: SidebarMenuButtonOptions<E> = {},
): E =>
  ((options.element ?? h.button.attr("type", "button")) as E)
    .attrs({
      "data-slot": "sidebar-menu-button",
      "data-sidebar": "menu-button",
      "data-size": options.size ?? "default",
      "data-active": options.isActive ? "" : undefined,
    })
    .class(cn(sidebarMenuButtonVariants({ variant: options.variant, size: options.size }), options.class));

/** `SidebarMenuButton` with shadcn's `tooltip`, which shows while the sidebar is icons. */
export const SidebarMenuTooltipButton = <M>(
  h: Html.H<M>,
  sidebar: SidebarControl<M>,
  options: SidebarMenuButtonOptions<El<M, "button">> & { readonly tooltip: string; readonly children: ReadonlyArray<View.Input<M, never>>;
    /** What follows the button and styles itself after it: a `SidebarMenuBadge` or a `SidebarMenuAction`. */
    readonly after?: View.Input<M, never>;
  },
) => {
  const { isMobile, open, tooltip } = sidebar.state;
  const show = (tooltip: string | null) => sidebar.onChange({ ...sidebar.state, tooltip });
  return Tooltip(h, {
    key: options.tooltip,
    props: { ...tooltipProps, side: "right", open: !open && !isMobile && tooltip === options.tooltip },
    onEmit: { RequestedOpen: () => show(options.tooltip), RequestedClose: () => show(null) },
    view: (parts) =>
      h.div.class("contents").children(
        parts.trigger(SidebarMenuButton(h, options)).children(...options.children),
        options.after,
        TooltipContent(h, parts).children(options.tooltip),
      ),
  });
};

export const SidebarMenuAction = <M, E extends AnyEl<M> = El<M, "button">>(
  h: Html.H<M>,
  options: Styled & { readonly element?: E; readonly showOnHover?: boolean } = {},
): E =>
  ((options.element ?? h.button) as E)
    .attrs({ "data-slot": "sidebar-menu-action", "data-sidebar": "menu-action" })
    .class(cn("absolute top-1.5 right-1 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0", options.showOnHover && "group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0", options.class));

export const SidebarMenuBadge = styled("div", "sidebar-menu-badge", "pointer-events-none absolute right-1 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-medium text-sidebar-foreground tabular-nums select-none group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 peer-data-active/menu-button:text-sidebar-accent-foreground", { "data-sidebar": "menu-badge" });

/** shadcn picks a random width. A view is pure, so the caller gives one. */
export const SidebarMenuSkeleton = <M>(
  h: Html.H<M>,
  options: Styled & { readonly showIcon?: boolean; readonly width?: string } = {},
) =>
  h.div
    .attrs({ "data-slot": "sidebar-menu-skeleton", "data-sidebar": "menu-skeleton" })
    .class(cn("flex h-8 items-center gap-2 rounded-md px-2", options.class))
    .children(
      options.showIcon && Skeleton(h, { class: "size-4 rounded-md" }).attr("data-sidebar", "menu-skeleton-icon"),
      Skeleton(h, { class: "h-4 max-w-(--skeleton-width) flex-1" })
        .attr("data-sidebar", "menu-skeleton-text")
        .style({ "--skeleton-width": options.width ?? "70%" }),
    );

export const SidebarMenuSub = styled("ul", "sidebar-menu-sub", "mx-3.5 flex min-w-0 translate-x-px flex-col gap-1 border-l border-sidebar-border px-2.5 py-0.5 group-data-[collapsible=icon]:hidden", { "data-sidebar": "menu-sub" });
export const SidebarMenuSubItem = styled("li", "sidebar-menu-sub-item", "group/menu-sub-item relative", { "data-sidebar": "menu-sub-item" });

export const SidebarMenuSubButton = <M, E extends AnyEl<M> = El<M, "a">>(
  h: Html.H<M>,
  options: Styled & { readonly element?: E; readonly size?: "sm" | "md"; readonly isActive?: boolean } = {},
): E =>
  ((options.element ?? h.a) as E)
    .attrs({
      "data-slot": "sidebar-menu-sub-button",
      "data-sidebar": "menu-sub-button",
      "data-size": options.size ?? "md",
      "data-active": options.isActive ? "" : undefined,
    })
    .class(cn("flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-md px-2 text-sidebar-foreground ring-sidebar-ring outline-hidden group-data-[collapsible=icon]:hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-sm data-[size=sm]:text-xs data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground", options.class));
