import type { Texts } from "@lad2/texts/texts";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Bell, CircleUserRound, CreditCard, Ellipsis, type IconNode, LogOut } from "lucide";
import type { Rows } from "../ui/lib/trace-rows.ts";
import { cn, Icon, menuEvents, type Parts, type Slot, type Styled } from "../ui/lib/ui.ts";
import { Avatar, AvatarFallback, AvatarImage, AvatarRoot } from "../ui/avatar.ts";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "../ui/breadcrumb.ts";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, dropdownMenuProps,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "../ui/dropdown-menu.ts";
import { Separator } from "../ui/separator.ts";
import {
  SidebarGroup, SidebarGroupLabel, SidebarMenu, SidebarMenuAction, SidebarMenuButton, SidebarMenuItem, type SidebarControl,
  SidebarTrigger,
} from "../ui/sidebar.ts";

/** What the caller keeps for a page with a sidebar. */
export interface NavControl<M> {
  /** The texts, in the page's language. */
  readonly t: Texts;
  readonly sidebar: SidebarControl<M>;
  /** The open menu, by its id. One is open at a time. */
  readonly menu: string | null;
  readonly onMenu: (menu: string | null) => M;
  /** The sidebar's sections that open and close, by their titles. */
  readonly sections: Rows<M>;
}

export interface NavLink {
  readonly title: string;
  readonly href?: string;
}
export interface NavIconLink extends NavLink {
  readonly icon: IconNode;
}

export interface User {
  readonly name: string;
  readonly email: string;
  readonly avatar?: string;
  /** Shown until the picture has loaded. */
  readonly initials: string;
}

export const link = <M>(h: Html.H<M>, { href = "#" }: { readonly href?: string } = {}) => h.a.attr("href", href);

/** A menu that opens beside the sidebar, and below its button on a phone. */
export const NavMenu = <M>(
  h: Html.H<M>,
  nav: NavControl<M>,
  options: {
    readonly id: string;
    readonly items: ReadonlyArray<{ readonly value: string; readonly label: string }>;
    readonly align?: "start" | "end";
    readonly onPick?: ((value: string) => M) | undefined;
    readonly view: (menu: Parts<typeof DropdownMenu>) => View.Content<M>;
  },
) =>
  DropdownMenu(h, {
    key: options.id,
    props: {
      ...dropdownMenuProps,
      side: nav.sidebar.state.isMobile ? "bottom" : "right",
      align: options.align ?? "start",
      items: options.items,
      open: nav.menu === options.id,
    },
    onEmit: menuEvents((open) => nav.onMenu(open ? options.id : null), ({ value }) => options.onPick?.(value)),
    view: options.view,
  });

export interface NavAction {
  readonly title: string;
  readonly icon: IconNode;
  readonly destructive?: boolean;
}

/** Links that each have a menu of `actions`: projects, documents. */
export const NavItems = <M>(
  h: Html.H<M>,
  nav: NavControl<M>,
  options: {
    readonly title: string;
    readonly items: ReadonlyArray<NavIconLink>;
    readonly actions: ReadonlyArray<NavAction>;
    readonly onAction?: ((item: string, action: string) => M) | undefined;
    readonly menuClass?: string;
  },
) =>
  SidebarGroup(h, { class: "group-data-[collapsible=icon]:hidden" }).children(
    SidebarGroupLabel(h).children(options.title),
    SidebarMenu(h).children(
      options.items.map((item) =>
        NavMenu(h, nav, {
          id: `${options.title}/${item.title}`,
          align: nav.sidebar.state.isMobile ? "end" : "start",
          items: options.actions.map(({ title }) => ({ value: title, label: title })),
          onPick: options.onAction && ((action) => options.onAction!(item.title, action)),
          view: (menu) =>
            SidebarMenuItem(h).children(
              SidebarMenuButton(h, { element: link(h, item) }).children(Icon(h, item.icon), h.span(item.title)),
              DropdownMenuTrigger(h, menu, SidebarMenuAction(h, { showOnHover: true, class: "aria-expanded:bg-muted" })).children(
                Icon(h, Ellipsis),
                h.span.class("sr-only").children(`More about ${item.title}`),
              ),
              DropdownMenuContent(h, menu, { class: options.menuClass ?? "w-fit" }).children(
                options.actions.flatMap(({ destructive, icon, title }) => [
                  destructive && DropdownMenuSeparator(h, menu),
                  DropdownMenuItem(h, menu, { value: title, variant: destructive ? "destructive" : "default" }).children(
                    Icon(h, icon),
                    h.span(title),
                  ),
                ]),
              ),
            ),
        }),
      ),
      SidebarMenuItem(h).children(
        SidebarMenuButton(h, { class: "text-sidebar-foreground/70" }).children(
          Icon(h, Ellipsis, { class: "text-sidebar-foreground/70" }),
          h.span("More"),
        ),
      ),
    ),
  );

const userActions = [
  { title: "Account", icon: CircleUserRound },
  { title: "Billing", icon: CreditCard },
  { title: "Notifications", icon: Bell },
];

/** The signed-in user, with their menu. `actions` come before Log out. */
export const NavUser = <M>(
  h: Html.H<M>,
  nav: NavControl<M>,
  options: {
    readonly user: User;
    readonly icon: IconNode;
    readonly actions?: ReadonlyArray<ReadonlyArray<NavAction>>;
    readonly onAction?: ((action: string) => M) | undefined;
    readonly avatarClass?: string;
  },
) => {
  const { user } = options;
  const groups = options.actions ?? [userActions];
  const avatar = (key: string, className?: string) =>
    Avatar(h, {
      key,
      props: user.avatar === undefined ? {} : { src: user.avatar },
      view: (parts) =>
        AvatarRoot(h, parts, { class: className }).children(
          AvatarImage(h, parts, { alt: user.name }),
          AvatarFallback(h, parts, { class: options.avatarClass && "rounded-lg" })?.children(user.initials),
        ),
    });
  const names = (muted: string) =>
    h.div.class("grid flex-1 text-left text-sm leading-tight").children(
      h.span.class("truncate font-medium").children(user.name),
      h.span.class(cn("truncate text-xs", muted)).children(user.email),
    );
  return SidebarMenu(h).children(
    NavMenu(h, nav, {
      id: "user",
      align: "end",
      items: [...groups.flat(), { title: "Log out" }].map(({ title }) => ({ value: title, label: title })),
      onPick: options.onAction,
      view: (menu) =>
        SidebarMenuItem(h).children(
          DropdownMenuTrigger(h, menu, SidebarMenuButton(h, { size: "lg", class: "aria-expanded:bg-muted" })).children(
            avatar("button", options.avatarClass),
            names("text-foreground/70"),
            Icon(h, options.icon, { class: "ml-auto size-4" }),
          ),
          DropdownMenuContent(h, menu, { class: "min-w-56" }).children(
            DropdownMenuGroup(h, menu, { group: "user" }).children(
              DropdownMenuLabel(h, menu, { group: "user", class: "p-0 font-normal" }).children(
                h.div.class("flex items-center gap-2 px-1 py-1.5 text-left text-sm").children(avatar("menu"), names("text-muted-foreground")),
              ),
            ),
            groups.flatMap((actions, index) => [
              DropdownMenuSeparator(h, menu),
              DropdownMenuGroup(h, menu, { group: `actions-${index}` }).children(
                actions.map(({ icon, title }) => DropdownMenuItem(h, menu, { value: title }).children(Icon(h, icon), title)),
              ),
            ]),
            DropdownMenuSeparator(h, menu),
            DropdownMenuItem(h, menu, { value: "Log out" }).children(Icon(h, LogOut), "Log out"),
          ),
        ),
    }),
  );
};

/** The top of a page: the sidebar's button and where the reader is. The last of `path` is the page. */
export const PageHeader = <M>(
  h: Html.H<M>,
  nav: NavControl<M>,
  options: Styled & { readonly path: ReadonlyArray<NavLink>; readonly innerClass?: string; readonly triggerClass?: string },
) =>
  h.header.class(cn("flex h-16 shrink-0 items-center gap-2", options.class)).children(
    h.div.class(cn("flex items-center gap-2 px-4", options.innerClass)).children(
      SidebarTrigger(h, nav.sidebar, { class: options.triggerClass, t: nav.t }),
      Separator(h, { orientation: "vertical", class: "mr-2 data-vertical:h-4 data-vertical:self-auto" }),
      Breadcrumb(h).children(
        BreadcrumbList(h).children(
          options.path.flatMap((item, index) =>
            index === options.path.length - 1
              ? [BreadcrumbItem(h).children(BreadcrumbPage(h).children(item.title))]
              : [
                  BreadcrumbItem(h, { class: "hidden md:block" }).children(BreadcrumbLink(h, { element: link(h, item) }).children(item.title)),
                  BreadcrumbSeparator(h, { class: "hidden md:block" }),
                ],
          ),
        ),
      ),
    ),
  );

/** The grey boxes where a page's own content goes. */
export const Placeholder = <M>(h: Html.H<M>): Slot<M> => [
  h.div.class("grid auto-rows-min gap-4 md:grid-cols-3").children(
    [0, 1, 2].map(() => h.div.class("aspect-video rounded-xl bg-muted/50")),
  ),
  h.div.class("min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min"),
];
