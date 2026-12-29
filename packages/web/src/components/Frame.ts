import type { View } from "effect/ui";
import type { Texts } from "@lad2/texts/texts";
import type { Html } from "effect/ui/html";
import { SquarePen } from "lucide";
import { Button } from "./ui/button.ts";
import { Icon, type Slot } from "./ui/lib/ui.ts";
import {
  Sidebar, SidebarContent, type SidebarControl, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset,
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
  readonly headerTitle?: Slot<M>;
  readonly chatAction?: (chat: ChatSummary) => Slot<M>;
  readonly chatEditor?: (chat: ChatSummary) => Slot<M>;
  readonly archive?: { readonly toggle: Slot<M>; readonly chats: ReadonlyArray<ChatSummary> };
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
        h.h1.attr("aria-label", options.title).class("min-w-0 flex-1 truncate text-sm font-medium").children(options.headerTitle ?? options.title),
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
  const row = (chat: ChatSummary) => {
    const editor = options.chatEditor?.(chat);
    const action = options.chatAction?.(chat);
    // Reclaim the action's space while the hover-only button is hidden.
    const idle = action && !editor && chat.id !== current
      ? "md:[&:not(:hover,:focus-within,:has([aria-expanded=true]))]:[--action-width:0rem]"
      : "";
    return SidebarMenuItem(h, { class: idle }).key(chat.id).children(
      editor ?? SidebarMenuButton(h, {
        isActive: chat.id === current,
        class: action
          ? chat.answering ? "pr-[calc(2rem+var(--action-width,1.5rem))]!" : "pr-[calc(0.5rem+var(--action-width,1.5rem))]!"
          : chat.answering ? "pr-8" : undefined,
        element: h.button
          .attrs({ type: "button", "aria-current": chat.id === current ? "true" : undefined })
          .on("click", options.onOpenChat(chat.id)),
      }).children(h.span(chat.title)),
      !editor && chat.answering && SidebarMenuBadge(h, { class: action ? "right-[calc(0.25rem+var(--action-width,1.5rem))]" : "" }).children(
        Spinner(h, { label: t("aiChat.answering"), class: "size-3.5" }),
      ),
      !editor && action,
    );
  };

  return Sidebar(h, options.sidebar, { t }).children(
    SidebarHeader(h).children(
      SidebarMenu(h).children(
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
            : SidebarMenu(h).children(chats.map(row)),
        ),
      ),
      options.archive && SidebarGroup(h).children(
        options.archive.toggle,
        options.archive.chats.length > 0 && SidebarMenu(h).children(options.archive.chats.map(row)),
      ),
    ),
    options.navigation && SidebarFooter(h).children(SidebarMenu(h).children(options.navigation)),
  );
};
