import type { View } from "effect/ui";
import type { Texts } from "@lad2/texts/texts";
import type { Html } from "effect/ui/html";
import { SquarePen } from "lucide";
import { Button } from "./ui/button.ts";
import { Icon, type Slot } from "./ui/lib/ui.ts";
import {
  Sidebar, SidebarContent, type SidebarControl, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "./ui/sidebar.ts";
import { Spinner } from "./ui/spinner.ts";
/** A chat in the sidebar. */
export interface ChatSummary {
  readonly id: string;
  readonly title: string;
  /** The agent is writing a reply in it, open or not. */
  readonly answering: boolean;
}

export interface FrameOptions<M> {
  readonly t: Texts;
  readonly account?: Slot<M>;
  readonly navigation?: Slot<M>;
  readonly onNewChat: M;
  readonly sidebar: SidebarControl<M>;
  /** Your chats, newest first. */
  readonly chats: ReadonlyArray<ChatSummary>;
  /** The open chat, by its id. `null` is a new chat, not sent yet. */
  readonly current: string | null;
  readonly onOpenChat: (id: string) => M;
  /** The open chat's name, in the header. */
  readonly title: string;
}

export const Frame = <M, R>(h: Html.H<M>, options: FrameOptions<M>, content: View.Input<M, R>) => {
  const { sidebar, t } = options;
  return SidebarProvider(h, sidebar, { class: "h-svh" }).children(
    Chats(h, options),
    SidebarInset(h, { class: "h-svh min-w-0" }).children(
      h.header.class("flex h-12 shrink-0 items-center gap-2 px-4").children(
        SidebarTrigger(h, sidebar, { class: "-ml-1", t }),
        h.h1.class("min-w-0 flex-1 truncate text-sm font-medium").children(options.title),
        // The sidebar has it, while it is open beside the chat.
        (!sidebar.state.open || sidebar.state.isMobile) &&
          Button(h, { variant: "ghost", size: "icon-sm", onPress: options.onNewChat })
            .attr("aria-label", t("aiChat.newChat"))
            .children(Icon(h, SquarePen)),
        options.account,
      ),
      content,
    ),
  );
};

/** The sidebar: New chat, and your chats to switch between. On a phone it opens over the chat. */
const Chats = <M>(h: Html.H<M>, options: FrameOptions<M>) => {
  const { chats, current, t } = options;
  return Sidebar(h, options.sidebar, { t }).children(
    SidebarHeader(h).children(
      SidebarMenu(h).children(
        options.navigation,
        SidebarMenuItem(h).children(
          SidebarMenuButton(h, { element: h.button.attr("type", "button").on("click", options.onNewChat) }).children(
            Icon(h, SquarePen),
            h.span(t("aiChat.newChat")),
          ),
        ),
      ),
    ),
    SidebarContent(h).children(
      SidebarGroup(h).children(
        SidebarGroupLabel(h).children(t("aiChat.chats")),
        SidebarGroupContent(h).children(
          chats.length === 0
            ? h.p.class("px-2 text-sm text-muted-foreground").children(t("aiChat.noChats"))
            : SidebarMenu(h).children(
                chats.map((chat) =>
                  SidebarMenuItem(h).key(chat.id).children(
                    SidebarMenuButton(h, {
                      isActive: chat.id === current,
                      // Room for the spinner, so a long title ends before it.
                      class: chat.answering ? "pr-8" : undefined,
                      element: h.button
                        .attrs({ type: "button", "aria-current": chat.id === current ? "true" : undefined })
                        .on("click", options.onOpenChat(chat.id)),
                    }).children(h.span(chat.title)),
                    chat.answering && SidebarMenuBadge(h).children(Spinner(h, { label: t("aiChat.answering"), class: "size-3.5" })),
                  ),
                ),
              ),
        ),
      ),
    ),
  );
};
