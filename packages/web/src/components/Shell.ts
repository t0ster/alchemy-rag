import { ChatId } from "@lad2/domain/Chat/Chat.id";
import { CounterId } from "@lad2/domain/Counter/Counter.id";
import { UserId } from "@lad2/domain/User.id";
import { textsIn } from "@lad2/texts/texts";
import { Option, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Lad2UI } from "#Lad2UI";
import { Language } from "#language/components/Language";
import { CounterPage } from "#pages/Counter";
import { AppNavigation, AppRoute } from "#routes";
import { Frame } from "./Frame.ts";
import { SidebarMenuButton, SidebarMenuItem, SidebarState, sidebarStart } from "./ui/sidebar.ts";

const ChatPage = Component.lazy("ChatPage", () => import("#pages/Chat").then((module) => module.ChatPage));

const ShellMessage = UiSchema.TaggedEnum({
  ChangedSidebar: { sidebar: SidebarState },
  ClickedChat: { id: ChatId },
  ClickedNewChat: {},
  ClickedCounter: {},
  ChangedWorking: { id: ChatId, working: Schema.Boolean },
});

/** The sidebar stays mounted while each page owns its own commands and subscriptions. */
const ShellNoDeps = Html.component({
  name: "Shell",
  props: Schema.Struct({ userId: UserId, route: AppRoute }),
  slots: ["account"],
  reads: { language: Language },
  queries: {
    chats: { query: Lad2UI.Chats, args: ({ props }) => ({ key: props.userId }) },
  },
  model: Schema.Struct({ sidebar: SidebarState, answering: Schema.NullOr(ChatId), draftKey: Schema.Number }),
  message: ShellMessage,
}).make({
  init: () => ({ sidebar: sidebarStart, answering: null, draftKey: 0 }),
  update: {
    ChangedSidebar: ($, { sidebar }) => $.evolve({ sidebar }),
    ChangedWorking: ($, { id, working }) => $.evolve({ answering: working ? id : null }),
    ClickedCounter: ($) => $.evolve({ sidebar: { ...$.model.sidebar, openMobile: false } })
      .run(AppNavigation.Counter.push().pipe(Command.asNoop)),
    ClickedChat: ($, { id }) => $.evolve({ sidebar: { ...$.model.sidebar, openMobile: false } })
      .run(AppNavigation.Chat.push({ params: { chatId: id } }).pipe(Command.asNoop)),
    ClickedNewChat: ($) => {
      const sidebar = { ...$.model.sidebar, openMobile: false };
      if ($.props.route._tag === "NewChat") return $.evolve({ sidebar, draftKey: $.model.draftKey + 1 });
      return $.evolve({ sidebar }).run(AppNavigation.NewChat.push().pipe(Command.asNoop));
    },
  },
  view: (h, model) => {
    const t = textsIn(h.reads.language);
    const { route } = h.props;
    const current = route._tag === "Chat" ? route.params.chatId : null;
    const counterId = route._tag === "Counter" ? CounterId.make(route.search.counter?.trim() || "main") : null;
    const chats = Option.getOrUndefined(AsyncResult.value(h.queries.chats).pipe(
      Option.flatMap(({ state }) => state),
    ))?.chats ?? [];

    const title = counterId !== null ? t("counter.title", { id: counterId })
      : current === null ? t("aiChat.newChat")
      : chats.find((chat) => chat.chatId === current)?.title ?? t("chat.title");

    const page = counterId !== null
      ? CounterPage(h, { key: counterId, props: { counterId } })
      : ChatPage(h, {
          key: current ?? `new-${model.draftKey}`,
          props: { chatId: current },
          onEmit: { ChangedWorking: ({ working }) => current === null ? undefined : ShellMessage.ChangedWorking({ id: current, working }) },
          fallback: (result) => h.p.attr("role", "status").children(t(result._tag === "Failure" ? "chat.offline" : "chat.opening")),
        });

    return Frame(h, {
      t,
      title,
      current,
      account: h.slots.account,
      navigation: SidebarMenuItem(h).children(
        SidebarMenuButton(h, {
          isActive: counterId !== null,
          element: h.button.attr("type", "button").on("click", ShellMessage.ClickedCounter()),
        }).children(t("app.toCounter")),
      ),
      sidebar: { state: model.sidebar, onChange: (sidebar) => ShellMessage.ChangedSidebar({ sidebar }) },
      chats: chats.map(({ chatId, title }) => ({ id: chatId, title, answering: chatId === current && chatId === model.answering })),
      onOpenChat: (id) => ShellMessage.ClickedChat({ id: ChatId.make(id) }),
      onNewChat: ShellMessage.ClickedNewChat(),
    }, [
      h.queries.chats._tag === "Failure" && h.p.attr("role", "alert").children(t("chat.offline")),
      page,
    ]);
  },
});

export const Shell = ShellNoDeps.pipe(Component.provide(Lad2UI.layer));
