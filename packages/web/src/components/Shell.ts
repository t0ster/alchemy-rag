import { ChatId } from "@lad2/domain/Chat/Chat.id";
import { CounterId } from "@lad2/domain/Counter/Counter.id";
import { UserId } from "@lad2/domain/User.id";
import { textsIn } from "@lad2/texts/texts";
import { Option, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Hash } from "lucide";
import { Lad2UI } from "#Lad2UI";
import { Language } from "#language/components/Language";
import { CounterPage } from "#pages/Counter";
import { AppNavigation, AppRoute } from "#routes";
import { ChatControls, DeleteChatDialog } from "./ChatControls.ts";
import { Frame } from "./Frame.ts";
import { Icon } from "./ui/lib/ui.ts";
import { SidebarMenuButton, SidebarMenuItem, SidebarState, sidebarStart } from "./ui/sidebar.ts";

const ChatPage = Component.lazy("ChatPage", () => import("#pages/Chat").then((module) => module.ChatPage));

const Rename = Schema.Struct({ id: ChatId, title: Schema.String, header: Schema.Boolean });

const ShellMessage = UiSchema.TaggedEnum({
  ChangedChatMenu: { id: Schema.NullOr(Schema.String) },
  ClickedRename: Rename.fields,
  UpdatedTitle: { title: Schema.String },
  SavedTitle: {},
  CanceledRename: {},
  SucceededRename: {},
  FailedRename: {},
  ClickedDelete: { id: ChatId },
  CanceledDelete: {},
  ConfirmedDelete: {},
  SucceededDelete: { id: ChatId },
  FailedDelete: {},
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
  model: Schema.Struct({
    sidebar: SidebarState,
    answering: Schema.NullOr(ChatId),
    draftKey: Schema.Number,
    chatMenu: Schema.NullOr(Schema.String),
    renaming: Schema.NullOr(Rename),
    deleting: Schema.NullOr(ChatId),
    problem: Schema.NullOr(Schema.Literals(["aiChat.renameFailed", "aiChat.deleteFailed"])),
  }),
  message: ShellMessage,
}).make({
  init: () => ({ sidebar: sidebarStart, answering: null, draftKey: 0, chatMenu: null, renaming: null, deleting: null, problem: null }),
  update: {
    ChangedChatMenu: ($, { id }) => $.evolve({ chatMenu: id }),
    ClickedRename: ($, { id, title, header }) => $.evolve({
      chatMenu: null, renaming: { id, title, header }, problem: null,
    }),
    UpdatedTitle: ($, { title }) => $.model.renaming ? $.evolve({ renaming: { ...$.model.renaming, title } }) : $.model,
    CanceledRename: ($) => $.evolve({ renaming: null }),
    SavedTitle: ($) => {
      const edit = $.model.renaming;
      const title = edit?.title.trim();
      if (!edit || !title) return $.evolve({ renaming: null });

      return $.evolve({ renaming: null }).run(
        Lad2UI.RenameChat.make({ input: { chatId: edit.id, title } }).pipe(
          Command.match({
            onSuccess: () => ShellMessage.SucceededRename(),
            onFailure: () => ShellMessage.FailedRename(),
          }),
        ),
      );
    },
    SucceededRename: ($) => $.evolve({ problem: null }),
    FailedRename: ($) => $.evolve({ problem: "aiChat.renameFailed" }),
    ClickedDelete: ($, { id }) => $.evolve({ chatMenu: null, deleting: id, problem: null }),
    CanceledDelete: ($) => $.evolve({ deleting: null }),
    ConfirmedDelete: ($) => {
      const id = $.model.deleting;
      if (id === null) return $.model;

      return $.evolve({ deleting: null }).run(
        Lad2UI.DeleteChat.make({ input: { chatId: id } }).pipe(
          Command.match({
            onSuccess: () => ShellMessage.SucceededDelete({ id }),
            onFailure: () => ShellMessage.FailedDelete(),
          }),
        ),
      );
    },
    SucceededDelete: ($, { id }) => {
      const { route } = $.props;
      if (route._tag !== "Chat" || route.params.chatId !== id) return $.model;

      return $.evolve({ answering: null, sidebar: { ...$.model.sidebar, openMobile: false } })
        .run(AppNavigation.NewChat.replace().pipe(Command.asNoop));
    },
    FailedDelete: ($) => $.evolve({ problem: "aiChat.deleteFailed" }),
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

    const summaries = chats.map(({ chatId, title }) => ({
      id: chatId, title, answering: chatId === current && chatId === model.answering,
    }));
    const active = summaries.find((chat) => chat.id === current);
    const title = counterId !== null ? t("counter.title", { id: counterId })
      : current === null ? t("aiChat.newChat")
      : active?.title ?? t("chat.title");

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
        }).children(Icon(h, Hash), t("counter.label")),
      ),
      sidebar: { state: model.sidebar, onChange: (sidebar) => ShellMessage.ChangedSidebar({ sidebar }) },
      chats: summaries,
      ...ChatControls<typeof ShellMessage.Type>(h, {
        t, current: active, menu: model.chatMenu, edit: model.renaming,
        onMenu: (id) => ShellMessage.ChangedChatMenu({ id }),
        onDelete: (id) => ShellMessage.ClickedDelete({ id: ChatId.make(id) }),
        onRename: ({ id, title }, header) => ShellMessage.ClickedRename({ id: ChatId.make(id), title, header }),
        onUpdate: (title) => ShellMessage.UpdatedTitle({ title }),
        save: ShellMessage.SavedTitle(),
        cancel: ShellMessage.CanceledRename(),
      }),
      onOpenChat: (id) => ShellMessage.ClickedChat({ id: ChatId.make(id) }),
      onNewChat: ShellMessage.ClickedNewChat(),
    }, [
      DeleteChatDialog(h, {
        t,
        title: summaries.find((chat) => chat.id === model.deleting)?.title,
        cancel: ShellMessage.CanceledDelete(),
        confirm: ShellMessage.ConfirmedDelete(),
      }),
      model.problem && h.p.attr("role", "alert").children(t(model.problem)),
      h.queries.chats._tag === "Failure" && h.p.attr("role", "alert").children(t("chat.offline")),
      page,
    ]);
  },
});

export const Shell = ShellNoDeps.pipe(Component.provide(Lad2UI.layer));
