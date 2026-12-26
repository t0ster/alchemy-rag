import type { Html } from "effect/ui/html";
import type { IconNode } from "lucide";
import { Icon, type Slot } from "../ui/lib/ui.ts";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarMenuSkeleton, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarProvider, SidebarRail,
} from "../ui/sidebar.ts";
import { link, type NavControl, type NavLink, PageHeader } from "./nav.ts";

export interface Sidebar03Options<M> {
  readonly nav: NavControl<M>;
  readonly icon: IconNode;
  readonly title: string;
  readonly subtitle: string;
  /** `undefined` until they have loaded. */
  readonly items: ReadonlyArray<NavLink & { readonly items?: ReadonlyArray<NavLink & { readonly isActive?: boolean }> }> | undefined;
  readonly path: ReadonlyArray<NavLink>;
  readonly children: Slot<M>;
}

/** A sidebar with submenus. */
export const Sidebar03 = <M>(h: Html.H<M>, { children, icon, items, nav, path, subtitle, title }: Sidebar03Options<M>) =>
  SidebarProvider(h, nav.sidebar).children(
    Sidebar(h, nav.sidebar, { t: nav.t }).children(
      SidebarHeader(h).children(
        SidebarMenu(h).children(
          SidebarMenuItem(h).children(
            SidebarMenuButton(h, { size: "lg", element: link(h) }).children(
              h.div.class("flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground").children(Icon(h, icon, { class: "size-4" })),
              h.div.class("flex flex-col gap-0.5 leading-none").children(h.span.class("font-medium").children(title), h.span(subtitle)),
            ),
          ),
        ),
      ),
      SidebarContent(h).children(
        SidebarGroup(h).children(
          SidebarMenu(h).children(
            items === undefined
              ? ["60%", "80%", "50%", "70%", "65%", "40%"].map((width) => SidebarMenuItem(h).children(SidebarMenuSkeleton(h, { width })))
              : items.map((item) =>
                  SidebarMenuItem(h).key(item.title).children(
                    SidebarMenuButton(h, { element: link(h, item), class: "font-medium" }).children(item.title),
                    item.items !== undefined &&
                      item.items.length > 0 &&
                      SidebarMenuSub(h).children(
                        item.items.map((sub) =>
                          SidebarMenuSubItem(h).key(sub.title).children(
                            SidebarMenuSubButton(h, { isActive: sub.isActive === true, element: link(h, sub) }).children(sub.title),
                          ),
                        ),
                      ),
                  ),
                ),
          ),
        ),
      ),
      SidebarRail(h, nav.sidebar),
    ),
    SidebarInset(h).children(
      PageHeader(h, nav, { path, class: "border-b", innerClass: "px-3" }),
      h.div.class("flex flex-1 flex-col gap-4 p-4").children(children),
    ),
  );
