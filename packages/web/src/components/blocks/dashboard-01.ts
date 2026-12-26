import type { Html } from "effect/ui/html";
import { CircleAlert, CirclePlus, EllipsisVertical, Folder, type IconNode, Mail, Share, Trash2 } from "lucide";
import { Icon } from "../ui/lib/ui.ts";
import { Button } from "../ui/button.ts";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "../ui/empty.ts";
import { Separator } from "../ui/separator.ts";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarHeader, SidebarInset, SidebarMenu,
  SidebarMenuButton, SidebarMenuItem, SidebarMenuTooltipButton, SidebarProvider, SidebarTrigger,
} from "../ui/sidebar.ts";
import { Toaster } from "../ui/sonner.ts";
import { DataTable, type DocumentRow } from "./data-table.ts";
import { link, type NavControl, type NavIconLink, NavItems, NavUser, type User } from "./nav.ts";
import { type SectionCard, SectionCards } from "./section-cards.ts";
import { VisitorsChart } from "./visitors-chart.ts";

export interface DashboardData {
  readonly cards: ReadonlyArray<SectionCard>;
  readonly visitors: ReadonlyArray<{ readonly date: string; readonly desktop: number; readonly mobile: number }>;
  readonly documents: ReadonlyArray<DocumentRow>;
}

export interface Dashboard01Options<M> {
  readonly nav: NavControl<M>;
  readonly logo: IconNode;
  readonly company: string;
  readonly title: string;
  readonly main: ReadonlyArray<NavIconLink>;
  readonly documents: ReadonlyArray<NavIconLink>;
  readonly secondary: ReadonlyArray<NavIconLink>;
  readonly user: User;
  /** What the page shows, or how far loading it has come. */
  readonly data: DashboardData | "loading" | { readonly error: string; readonly onRetry: M };
}

/** A dashboard with sidebar, charts and data table. */
export const Dashboard01 = <M>(h: Html.H<M>, options: Dashboard01Options<M>) => {
  const { nav } = options;
  return SidebarProvider(h, nav.sidebar)
    .style({ "--sidebar-width": "calc(var(--spacing) * 72)", "--header-height": "calc(var(--spacing) * 12)" })
    .children(
      Sidebar(h, nav.sidebar, { variant: "inset", collapsible: "offcanvas", t: nav.t }).children(
        SidebarHeader(h).children(
          SidebarMenu(h).children(
            SidebarMenuItem(h).children(
              SidebarMenuButton(h, { element: link(h), class: "data-[slot=sidebar-menu-button]:p-1.5!" }).children(
                Icon(h, options.logo, { class: "size-5!" }),
                h.span.class("text-base font-semibold").children(options.company),
              ),
            ),
          ),
        ),
        SidebarContent(h).children(
          NavMain(h, nav, options.main),
          NavItems(h, nav, {
            title: "Documents",
            items: options.documents,
            menuClass: "w-24",
            actions: [
              { title: "Open", icon: Folder },
              { title: "Share", icon: Share },
              { title: "Delete", icon: Trash2, destructive: true },
            ],
          }),
          SidebarGroup(h, { class: "mt-auto" }).children(
            SidebarGroupContent(h).children(
              SidebarMenu(h).children(
                options.secondary.map((item) =>
                  SidebarMenuItem(h).key(item.title).children(
                    SidebarMenuButton(h, { element: link(h, item) }).children(Icon(h, item.icon), h.span(item.title)),
                  ),
                ),
              ),
            ),
          ),
        ),
        SidebarFooter(h).children(
          NavUser(h, nav, { user: options.user, icon: EllipsisVertical, avatarClass: "rounded-lg grayscale" }),
        ),
      ),
      SidebarInset(h, { class: "min-w-0" }).children(
        SiteHeader(h, nav, options.title),
        h.div.class("flex flex-1 flex-col").children(
          h.div.class("@container/main flex flex-1 flex-col gap-2").children(content(h, options)),
        ),
      ),
    );
};

const content = <M>(h: Html.H<M>, { data, nav }: Dashboard01Options<M>) => {
  if (typeof data === "object" && "error" in data) {
    return Empty(h).children(
      EmptyHeader(h).children(
        EmptyMedia(h, { variant: "icon" }).children(Icon(h, CircleAlert)),
        EmptyTitle(h).children("The dashboard didn't load"),
        EmptyDescription(h).children(data.error),
      ),
      EmptyContent(h).children(Button(h, { variant: "outline", onPress: data.onRetry }).children("Try again")),
    );
  }
  const { isMobile } = nav.sidebar.state;
  const loaded = data === "loading" ? undefined : data;
  return h.div
    .class("flex flex-col gap-4 py-4 md:gap-6 md:py-6")
    .attr("aria-busy", loaded === undefined ? "true" : undefined)
    .children(
      SectionCards(h, { cards: loaded?.cards }),
      h.div.class("px-4 lg:px-6").children(VisitorsChart(h, { props: { data: loaded?.visitors, isMobile } })),
      Toaster(h, { children: DataTable(h, { props: { rows: loaded?.documents, isMobile } }) }),
    );
};

const NavMain = <M>(h: Html.H<M>, nav: NavControl<M>, items: ReadonlyArray<NavIconLink>) =>
  SidebarGroup(h).children(
    SidebarGroupContent(h, { class: "flex flex-col gap-2" }).children(
      SidebarMenu(h).children(
        SidebarMenuItem(h, { class: "flex items-center gap-2" }).children(
          SidebarMenuTooltipButton(h, nav.sidebar, {
            tooltip: "Quick Create",
            class: "min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground",
            children: [Icon(h, CirclePlus), h.span("Quick Create")],
          }),
          Button(h, { size: "icon", variant: "outline", class: "size-8 group-data-[collapsible=icon]:opacity-0" }).children(
            Icon(h, Mail),
            h.span.class("sr-only").children("Inbox"),
          ),
        ),
      ),
      SidebarMenu(h).children(
        items.map(({ icon, title }) =>
          SidebarMenuItem(h).key(title).children(
            SidebarMenuTooltipButton(h, nav.sidebar, { tooltip: title, children: [Icon(h, icon), h.span(title)] }),
          ),
        ),
      ),
    ),
  );

const SiteHeader = <M>(h: Html.H<M>, nav: NavControl<M>, title: string) =>
  h.header.class("flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)").children(
    h.div.class("flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6").children(
      SidebarTrigger(h, nav.sidebar, { class: "-ml-1", t: nav.t }),
      Separator(h, { orientation: "vertical", class: "mx-2 h-4 data-vertical:self-auto" }),
      h.h1.class("text-base font-medium").children(title),
    ),
  );
