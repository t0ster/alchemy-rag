import type { Html } from "effect/ui/html";
import {
  ArrowRight, BadgeCheck, Bell, ChevronRight, ChevronsUpDown, CreditCard, Folder, type IconNode, Plus, Sparkles, Trash2,
} from "lucide";
import { Icon, type Slot } from "../ui/lib/ui.ts";
import { Collapsible, CollapsibleContent } from "../ui/collapsible.ts";
import {
  DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu.ts";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarMenuTooltipButton,
  SidebarProvider, SidebarRail,
} from "../ui/sidebar.ts";
import { link, type NavControl, type NavIconLink, NavItems, type NavLink, NavMenu, NavUser, PageHeader, type User } from "./nav.ts";

export interface Team {
  readonly name: string;
  readonly logo: IconNode;
  readonly plan: string;
}

export interface Sidebar07Options<M> {
  readonly nav: NavControl<M>;
  readonly teams: ReadonlyArray<Team>;
  /** The active team's name. */
  readonly team: string;
  readonly onTeam: (name: string) => M;
  readonly items: ReadonlyArray<NavIconLink & { readonly isActive?: boolean; readonly items: ReadonlyArray<NavLink> }>;
  readonly projects: ReadonlyArray<NavIconLink>;
  readonly user: User;
  readonly path: ReadonlyArray<NavLink>;
  readonly children: Slot<M>;
}

/** A sidebar that collapses to icons. */
export const Sidebar07 = <M>(h: Html.H<M>, options: Sidebar07Options<M>) => {
  const { nav } = options;
  return SidebarProvider(h, nav.sidebar).children(
    Sidebar(h, nav.sidebar, { collapsible: "icon", t: nav.t }).children(
      SidebarHeader(h).children(TeamSwitcher(h, options)),
      SidebarContent(h).children(
        NavMain(h, nav, options.items),
        NavItems(h, nav, {
          title: "Projects",
          items: options.projects,
          actions: [
            { title: "View Project", icon: Folder },
            { title: "Share Project", icon: ArrowRight },
            { title: "Delete Project", icon: Trash2, destructive: true },
          ],
        }),
      ),
      SidebarFooter(h).children(
        NavUser(h, nav, {
          user: options.user,
          icon: ChevronsUpDown,
          actions: [
            [{ title: "Upgrade to Pro", icon: Sparkles }],
            [
              { title: "Account", icon: BadgeCheck },
              { title: "Billing", icon: CreditCard },
              { title: "Notifications", icon: Bell },
            ],
          ],
        }),
      ),
      SidebarRail(h, nav.sidebar),
    ),
    SidebarInset(h).children(
      PageHeader(h, nav, {
        path: options.path,
        class: "transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12",
        triggerClass: "-ml-1",
      }),
      h.div.class("flex flex-1 flex-col gap-4 p-4 pt-0").children(options.children),
    ),
  );
};

const TeamSwitcher = <M>(h: Html.H<M>, { nav, onTeam, team, teams }: Sidebar07Options<M>) => {
  const active = teams.find(({ name }) => name === team) ?? teams[0];
  return (
    active &&
    SidebarMenu(h).children(
      NavMenu(h, nav, {
        id: "team",
        items: [...teams.map(({ name }) => ({ value: name, label: name })), { value: "add", label: "Add team" }],
        onPick: (value) => (value === "add" ? nav.onMenu(null) : onTeam(value)),
        view: (menu) =>
          SidebarMenuItem(h).children(
            DropdownMenuTrigger(h, menu, SidebarMenuButton(h, {
              size: "lg",
              class: "data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground",
            })).children(
              h.div.class("flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground").children(Icon(h, active.logo)),
              h.div.class("grid flex-1 text-left text-sm leading-tight").children(
                h.span.class("truncate font-medium").children(active.name),
                h.span.class("truncate text-xs").children(active.plan),
              ),
              Icon(h, ChevronsUpDown, { class: "ml-auto" }),
            ),
            DropdownMenuContent(h, menu, { class: "w-fit" }).children(
              DropdownMenuGroup(h, menu, { group: "teams" }).children(
                DropdownMenuLabel(h, menu, { group: "teams", class: "text-xs text-muted-foreground" }).children("Teams"),
                teams.map(({ logo, name }, index) =>
                  DropdownMenuItem(h, menu, { value: name, class: "gap-2 p-2" }).children(
                    h.div.class("flex size-6 items-center justify-center rounded-md border").children(Icon(h, logo)),
                    name,
                    DropdownMenuShortcut(h).children(`⌘${index + 1}`),
                  ),
                ),
              ),
              DropdownMenuSeparator(h, menu),
              DropdownMenuItem(h, menu, { value: "add", class: "gap-2 p-2" }).children(
                h.div.class("flex size-6 items-center justify-center rounded-md border bg-transparent").children(Icon(h, Plus, { class: "size-4" })),
                h.div.class("font-medium text-muted-foreground").children("Add team"),
              ),
            ),
          ),
      }),
    )
  );
};

const NavMain = <M>(h: Html.H<M>, nav: NavControl<M>, items: Sidebar07Options<M>["items"]) =>
  SidebarGroup(h).children(
    SidebarGroupLabel(h).children("Platform"),
    SidebarMenu(h).children(
      items.map((item) =>
        Collapsible(h, {
          key: item.title,
          props: { open: nav.sections.isOpen(item.title, item.isActive === true) },
          onEmit: { Toggled: ({ open }) => nav.sections.toggle(item.title, open), Settled: () => undefined },
          view: (collapsible) =>
            collapsible.root(SidebarMenuItem(h, { class: "group/collapsible" })).children(
              SidebarMenuTooltipButton(h, nav.sidebar, {
                tooltip: item.title,
                element: collapsible.trigger(h.button),
                children: [
                  Icon(h, item.icon),
                  h.span(item.title),
                  Icon(h, ChevronRight, { class: "ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90" }),
                ],
              }),
              CollapsibleContent(h, collapsible)?.children(
                SidebarMenuSub(h).children(
                  item.items.map((sub) =>
                    SidebarMenuSubItem(h).key(sub.title).children(SidebarMenuSubButton(h, { element: link(h, sub) }).children(h.span(sub.title))),
                  ),
                ),
              ),
            ),
        }),
      ),
    ),
  );
