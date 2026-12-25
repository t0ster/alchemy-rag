import type { Html } from "effect/ui/html";
import type { Drawer as KitDrawer } from "effect/ui/kit";
import { cn, type El, type Parts, type Styled, styled } from "../../lib/ui.ts";

export { Drawer } from "effect/ui/kit";

type DrawerParts = Parts<typeof KitDrawer>;

export const DrawerTrigger = <M>(h: Html.H<M>, drawer: DrawerParts, element: El<M, "button"> = h.button) =>
  drawer.trigger(element.attr("data-slot", "drawer-trigger"));

export const DrawerClose = <M>(h: Html.H<M>, drawer: DrawerParts, element: El<M, "button"> = h.button) =>
  drawer.close(element.attr("data-slot", "drawer-close"));

export const DrawerOverlay = <M>(h: Html.H<M>, drawer: DrawerParts, options: Styled = {}) =>
  drawer.backdrop(h.div.attr("data-slot", "drawer-overlay").class(cn("fixed inset-0 z-50 min-h-dvh bg-black/10 opacity-[max(var(--drawer-overlay-min-opacity,0),calc(1-var(--drawer-swipe-progress)))] transition-opacity duration-450 ease-[cubic-bezier(0.32,0.72,0,1)] select-none data-ending-style:pointer-events-none data-ending-style:opacity-0 data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-snap-points:[--drawer-overlay-min-opacity:0.5] data-starting-style:opacity-0 data-swiping:duration-0 supports-backdrop-filter:backdrop-blur-xs supports-[-webkit-touch-callout:none]:absolute", options.class)));

export const DrawerSwipeHandle = styled("div", "drawer-swipe-handle", "relative z-10 flex shrink-0 cursor-grab transition-opacity duration-200 group-data-nested-drawer-open/drawer-popup:opacity-0 group-data-nested-drawer-swiping/drawer-popup:opacity-100 group-data-[swipe-axis=x]/drawer-popup:h-full group-data-[swipe-axis=x]/drawer-popup:w-3 group-data-[swipe-axis=x]/drawer-popup:items-center group-data-[swipe-axis=y]/drawer-popup:h-3 group-data-[swipe-axis=y]/drawer-popup:w-full group-data-[swipe-axis=y]/drawer-popup:justify-center group-data-[swipe-direction=down]/drawer-popup:items-end group-data-[swipe-direction=left]/drawer-popup:order-last group-data-[swipe-direction=left]/drawer-popup:justify-start group-data-[swipe-direction=right]/drawer-popup:justify-end group-data-[swipe-direction=up]/drawer-popup:order-last group-data-[swipe-direction=up]/drawer-popup:items-start after:block after:shrink-0 after:rounded-full after:bg-muted group-data-[swipe-axis=x]/drawer-popup:after:h-24 group-data-[swipe-axis=x]/drawer-popup:after:w-1 group-data-[swipe-axis=y]/drawer-popup:after:h-1 group-data-[swipe-axis=y]/drawer-popup:after:w-24 active:cursor-grabbing", { "aria-hidden": "true" });

/** `swipeDirection`, `modal` and `snapPoints` repeat the `Drawer`'s own props. */
export const DrawerContent = <M>(
  h: Html.H<M>,
  drawer: DrawerParts,
  options: Styled & {
    readonly swipeDirection?: "down" | "up" | "left" | "right";
    readonly modal?: boolean;
    readonly snapPoints?: boolean;
    readonly showSwipeHandle?: boolean;
  } = {},
) => {
  const { modal = true, snapPoints = false, showSwipeHandle = false, swipeDirection = "down" } = options;
  const snap = snapPoints ? "" : undefined;
  const portal = drawer.portal(h.div.attr("data-slot", "drawer-portal"));
  return (
    portal &&
    drawer.content(h.div.attr("data-slot", "drawer-content").class(cn("flex min-h-0 flex-1 flex-col overflow-hidden overscroll-contain rounded-[inherit] transition-opacity duration-300 ease-[cubic-bezier(0.45,1.005,0,1.005)] select-text group-data-nested-drawer-open/drawer-popup:opacity-0 group-data-nested-drawer-swiping/drawer-popup:opacity-100 group-data-swiping/drawer-popup:select-none", options.class))).forward((content) =>
      portal.children(
        modal && DrawerOverlay(h, drawer)?.attr("data-snap-points", snap),
        drawer.viewport(h.div.attrs({ "data-slot": "drawer-viewport", "data-modal": String(modal) }).class("pointer-events-none fixed inset-0 z-50 select-none data-[modal=true]:pointer-events-auto")).children(
          drawer
            .popup(
              h.div
                .attrs({
                  "data-slot": "drawer-popup",
                  "data-swipe-axis": swipeDirection === "down" || swipeDirection === "up" ? "y" : "x",
                  "data-snap-points": snap,
                })
                .class(
                  cn(
                    // Base.
                    "group/drawer-popup pointer-events-auto fixed z-50 m-(--drawer-inset,0px) flex h-(--drawer-content-height) max-h-(--drawer-content-max-height,none) min-h-0 w-(--drawer-content-width,auto) transform-[translate3d(var(--translate-x,0px),var(--translate-y,0px),0)_scale(var(--stack-scale))] flex-col bg-popover text-sm text-popover-foreground transition-[transform,height,opacity,filter] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform outline-none select-none [interpolate-size:allow-keywords] data-[swipe-direction=down]:rounded-t-xl data-[swipe-direction=down]:border-t data-[swipe-direction=left]:rounded-r-xl data-[swipe-direction=left]:border-r data-[swipe-direction=right]:rounded-l-xl data-[swipe-direction=right]:border-l data-[swipe-direction=up]:rounded-b-xl data-[swipe-direction=up]:border-b",
                    // Nested.
                    "data-nested-drawer-open:overflow-hidden data-nested-drawer-open:brightness-95",
                    // Bleed.
                    "after:pointer-events-none after:absolute after:bg-(--drawer-bleed-background,var(--color-popover)) data-[swipe-axis=x]:after:inset-y-0 data-[swipe-axis=x]:after:w-(--bleed) data-[swipe-axis=y]:after:inset-x-0 data-[swipe-axis=y]:after:h-(--bleed) data-[swipe-direction=down]:after:top-full data-[swipe-direction=left]:after:right-full data-[swipe-direction=right]:after:left-full data-[swipe-direction=up]:after:bottom-full",
                    // Sizing.
                    "[--drawer-content-height:var(--drawer-height,auto)] data-[swipe-axis=x]:[--drawer-content-width:75%] data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-6rem)] data-[swipe-axis=y]:data-snap-points:[--drawer-content-height:100dvh] data-[swipe-axis=x]:sm:[--drawer-content-width:24rem]",
                    // Stack.
                    "[--bleed:3rem] [--peek:1rem] [--stack-height:var(--drawer-frontmost-height,var(--drawer-height,0px))] [--stack-peek-offset:max(0px,calc((var(--nested-drawers)-var(--stack-progress))*var(--peek)))] [--stack-progress:clamp(0,var(--drawer-swipe-progress),1)] [--stack-scale-base:max(0,calc(1-(var(--nested-drawers)*var(--stack-step))))] [--stack-scale:clamp(0,calc(var(--stack-scale-base)+(var(--stack-step)*var(--stack-progress))),1)] [--stack-shrink:calc(1-var(--stack-scale))] [--stack-step:0.05]",
                    // Transitions.
                    "data-ending-style:transform-(--closed-transform) data-ending-style:opacity-[0.9999] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-nested-drawer-swiping:duration-0 data-ending-style:data-nested-drawer-swiping:duration-[calc(var(--drawer-swipe-strength)*400ms)] data-starting-style:transform-(--closed-transform) data-swiping:duration-0 data-ending-style:data-swiping:duration-[calc(var(--drawer-swipe-strength)*400ms)]",
                    // Axis: y.
                    "data-[swipe-axis=y]:inset-x-0 data-[swipe-axis=y]:data-nested-drawer-open:h-(--stack-height)",
                    // Axis: x.
                    "data-[swipe-axis=x]:inset-y-0 data-[swipe-axis=x]:flex-row",
                    // Direction: down.
                    "data-[swipe-direction=down]:bottom-0 data-[swipe-direction=down]:origin-bottom data-[swipe-direction=down]:[--closed-transform:translate3d(0,calc(100%+var(--drawer-inset,0px)+2px),0)] data-[swipe-direction=down]:[--translate-y:calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y)-var(--stack-peek-offset)-(var(--stack-shrink)*var(--stack-height)))]",
                    // Direction: up.
                    "data-[swipe-direction=up]:top-0 data-[swipe-direction=up]:origin-top data-[swipe-direction=up]:[--closed-transform:translate3d(0,calc(-100%-var(--drawer-inset,0px)-2px),0)] data-[swipe-direction=up]:[--translate-y:calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y)+var(--stack-peek-offset)+(var(--stack-shrink)*var(--stack-height)))]",
                    // Direction: left.
                    "data-[swipe-direction=left]:left-0 data-[swipe-direction=left]:origin-left data-[swipe-direction=left]:[--closed-transform:translate3d(calc(-100%-var(--drawer-inset,0px)-2px),0,0)] data-[swipe-direction=left]:[--translate-x:calc(var(--drawer-swipe-movement-x)+var(--stack-peek-offset)+(var(--stack-shrink)*100%))]",
                    // Direction: right.
                    "data-[swipe-direction=right]:right-0 data-[swipe-direction=right]:origin-right data-[swipe-direction=right]:[--closed-transform:translate3d(calc(100%+var(--drawer-inset,0px)+2px),0,0)] data-[swipe-direction=right]:[--translate-x:calc(var(--drawer-swipe-movement-x)-var(--stack-peek-offset)-(var(--stack-shrink)*100%))]",
                  ),
                ),
            )
            .children(showSwipeHandle && DrawerSwipeHandle(h), content),
        ),
      ),
    )
  );
};

export const DrawerHeader = styled("div", "drawer-header", "flex shrink-0 flex-col gap-0.5 p-4 pb-0 group-data-[swipe-axis=y]/drawer-popup:text-center md:gap-0.5 md:text-left");
export const DrawerFooter = styled("div", "drawer-footer", "mt-auto flex shrink-0 flex-col gap-2 p-4 pt-0");

export const DrawerTitle = <M>(h: Html.H<M>, drawer: DrawerParts, options: Styled = {}) =>
  drawer.title(h.h2.attr("data-slot", "drawer-title").class(cn("cn-font-heading text-base font-medium text-foreground", options.class)));

export const DrawerDescription = <M>(h: Html.H<M>, drawer: DrawerParts, options: Styled = {}) =>
  drawer.description(h.p.attr("data-slot", "drawer-description").class(cn("text-sm text-balance text-muted-foreground", options.class)));
