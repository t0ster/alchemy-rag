import { cva } from "class-variance-authority";
import { ChevronDown } from "lucide";
import type { Html } from "effect/ui/html";
import type { NavigationMenu as KitNavigationMenu } from "effect/ui/kit";
import { cn, type El, Icon, type Parts, type Styled } from "../../lib/ui.ts";

export { NavigationMenu } from "effect/ui/kit";

type NavigationMenuParts = Parts<typeof KitNavigationMenu>;

/** shadcn's defaults for the positioner. The kit takes them on the root. */
export const navigationMenuProps = { side: "bottom", align: "start", sideOffset: 8 } as const;

export const NavigationMenuRoot = <M>(h: Html.H<M>, menu: NavigationMenuParts, options: Styled = {}) =>
  menu.root(h.nav.attr("data-slot", "navigation-menu").class(cn("group/navigation-menu relative flex max-w-max flex-1 items-center justify-center", options.class)));

export const NavigationMenuList = <M>(h: Html.H<M>, menu: NavigationMenuParts, options: Styled = {}) =>
  menu.list(h.ul.attr("data-slot", "navigation-menu-list").class(cn("group flex flex-1 list-none items-center justify-center gap-0", options.class)));

export const NavigationMenuItem = <M>(h: Html.H<M>, menu: NavigationMenuParts, options: Styled = {}) =>
  menu.item(h.li.attr("data-slot", "navigation-menu-item").class(cn("relative", options.class)));

export const navigationMenuTriggerStyle = cva("group/navigation-menu-trigger inline-flex h-9 w-max items-center justify-center rounded-lg px-2.5 py-1.5 text-sm font-medium transition-all outline-none hover:bg-muted focus:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-1 disabled:pointer-events-none disabled:opacity-50 data-popup-open:bg-muted/50 data-popup-open:hover:bg-muted data-open:bg-muted/50 data-open:hover:bg-muted data-open:focus:bg-muted");

export const NavigationMenuTrigger = <M>(
  h: Html.H<M>,
  menu: NavigationMenuParts,
  options: Styled & { readonly value: string },
) =>
  menu
    .trigger({
      element: h.button
        .attr("data-slot", "navigation-menu-trigger")
        .class(cn(navigationMenuTriggerStyle(), "group", options.class)),
      value: options.value,
    })
    .forward((trigger) => trigger.children(" ", Icon(h, ChevronDown, { class: "relative top-px ml-1 size-3 transition duration-300 group-data-popup-open/navigation-menu-trigger:rotate-180 group-data-open/navigation-menu-trigger:rotate-180" })));

/** The open item's panel. Draw it inside `NavigationMenuPositioner`. */
export const NavigationMenuContent = <M>(h: Html.H<M>, options: Styled & { readonly value: string }) =>
  h.div.key(options.value).attr("data-slot", "navigation-menu-content").class(cn("data-ending-style:data-activation-direction=left:translate-x-[50%] data-ending-style:data-activation-direction=right:translate-x-[-50%] data-starting-style:data-activation-direction=left:translate-x-[-50%] data-starting-style:data-activation-direction=right:translate-x-[50%] h-full w-auto p-1 transition-[opacity,transform,translate] duration-[0.35s] ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[viewport=false]/navigation-menu:rounded-lg group-data-[viewport=false]/navigation-menu:bg-popover group-data-[viewport=false]/navigation-menu:text-popover-foreground group-data-[viewport=false]/navigation-menu:shadow group-data-[viewport=false]/navigation-menu:ring-1 group-data-[viewport=false]/navigation-menu:ring-foreground/10 group-data-[viewport=false]/navigation-menu:duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-[motion=from-end]:slide-in-from-right-52 data-[motion=from-start]:slide-in-from-left-52 data-[motion=to-end]:slide-out-to-right-52 data-[motion=to-start]:slide-out-to-left-52 data-[motion^=from-]:animate-in data-[motion^=from-]:fade-in data-[motion^=to-]:animate-out data-[motion^=to-]:fade-out **:data-[slot=navigation-menu-link]:focus:ring-0 **:data-[slot=navigation-menu-link]:focus:outline-none group-data-[viewport=false]/navigation-menu:data-open:animate-in group-data-[viewport=false]/navigation-menu:data-open:fade-in-0 group-data-[viewport=false]/navigation-menu:data-open:zoom-in-95 group-data-[viewport=false]/navigation-menu:data-closed:animate-out group-data-[viewport=false]/navigation-menu:data-closed:fade-out-0 group-data-[viewport=false]/navigation-menu:data-closed:zoom-out-95", options.class));

/** The one popup that every item shares. Draw it last in the root. */
export const NavigationMenuPositioner = <M>(h: Html.H<M>, menu: NavigationMenuParts, options: Styled = {}) => {
  const portal = menu.portal(h.div);
  return (
    portal &&
    menu
      .viewport(h.div.class("relative size-full overflow-hidden"))
      .forward((viewport) =>
        portal.children(
          menu
            .positioner(h.div.class(cn("isolate z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom] duration-[0.35s] ease-[cubic-bezier(0.22,1,0.36,1)] data-instant:transition-none data-[side=bottom]:before:top-[-10px] data-[side=bottom]:before:right-0 data-[side=bottom]:before:left-0", options.class)))
            .children(menu.popup(h.div.class("data-[ending-style]:easing-[ease] xs:w-(--popup-width) relative h-(--popup-height) w-(--popup-width) origin-(--transform-origin) rounded-lg bg-popover text-popover-foreground shadow ring-1 ring-foreground/10 transition-[opacity,transform,width,height,scale,translate] duration-[0.35s] ease-[cubic-bezier(0.22,1,0.36,1)] outline-none data-ending-style:scale-90 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-90 data-starting-style:opacity-0")).children(viewport)),
        ),
      )
  );
};

export const NavigationMenuLink = <M>(
  h: Html.H<M>,
  menu: NavigationMenuParts,
  options: Styled & { readonly element?: El<M, "a">; readonly active?: boolean } = {},
) =>
  menu.link({
    element: (options.element ?? (h.a as El<M, "a">))
      .attr("data-slot", "navigation-menu-link")
      .class(cn("flex items-center gap-2 rounded-lg p-2 text-sm transition-all outline-none hover:bg-muted focus:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-1 in-data-[slot=navigation-menu-content]:rounded-md data-active:bg-muted/50 data-active:hover:bg-muted data-active:focus:bg-muted [&_svg:not([class*='size-'])]:size-4", options.class)),
    ...(options.active === undefined ? {} : { active: options.active }),
  });

export const NavigationMenuIndicator = <M>(h: Html.H<M>, options: Styled = {}) =>
  h.div.attr("data-slot", "navigation-menu-indicator").class(cn("top-full z-1 flex h-1.5 items-end justify-center overflow-hidden data-[state=hidden]:animate-out data-[state=hidden]:fade-out data-[state=visible]:animate-in data-[state=visible]:fade-in", options.class)).children(h.div.class("relative top-[60%] h-2 w-2 rotate-45 rounded-tl-sm bg-border shadow-md"));
