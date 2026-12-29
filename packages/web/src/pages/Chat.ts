import { SessionEvent, SessionLive, SessionUsage, StopReason } from "@alchemy.run/ai/Session";
import * as SessionClient from "@alchemy.run/ai/SessionClient";
import { ChatId } from "@lad2/domain/Chat/Chat.id";
import { MessageText } from "@lad2/domain/Chat/Message";
import { textsIn } from "@lad2/texts/texts";
import { Context, Effect, Layer, Schema, Stream } from "effect";
import { Command, Component, Head, Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Conversation } from "#components/AiChat";
import { type ChatMessage, type ChatPart, messageText } from "#components/ui/lib/chat";
import { MessageScrollerState } from "#components/ui/message-scroller";
import { Lad2UI } from "#Lad2UI";
import { Language } from "#language/components/Language";
import { AppNavigation } from "#routes";

const Item = Schema.Struct({
  seq: Schema.Number,
  reasoning: Schema.optional(Schema.String),
  role: Schema.Literals(["user", "assistant"]),
  text: Schema.String,
});

export const ChatEvents = UiSchema.TaggedEnum({ ChangedWorking: { working: Schema.Boolean } });

const Message = UiSchema.TaggedEnum({
  Scrolled: { scroll: MessageScrollerState },
  ChangedDraft: { draft: Schema.String },
  ClickedSend: {},
  CreatedId: { id: ChatId, text: MessageText },
  Started: { id: ChatId },
  SendFailed: { text: Schema.String },
  ClickedStop: {},
  Received: { event: SessionEvent },
  ToggledRow: { id: Schema.String, open: Schema.Boolean },
  ChangedContext: { open: Schema.Boolean },
  Failed: {},
  Disconnected: {},
  OpeningTimedOut: {},
  ChangedTip: { tip: Schema.NullOr(Schema.String) },
  ClickedCopy: { id: Schema.String, text: Schema.String },
  Copied: { id: Schema.String },
  ClearedCopy: { id: Schema.String },
});
type Message = typeof Message.Type;

// The page is keyed by chat id. Its subscription and commands share one socket until it unmounts.
export class ChatSocket extends Context.Service<ChatSocket, SessionClient.Connection | null>()("lad2/ChatSocket") {
  static readonly layer = (id: ChatId | null) =>
    Layer.effect(
      ChatSocket,
      id === null
        ? Effect.succeed(null)
        : SessionClient.connect(`/api/chats/${id}`, {
            reconnect: (_closed, attempt) => attempt > 5 ? undefined : "2 seconds",
          }).pipe(Effect.orDie),
    );
}

// The socket replays stored items on open, then follows the same transcript from the last sequence.
const follow = (id: ChatId) => Subscription.make("Chat", id, () =>
  Stream.unwrap(Effect.gen(function* () {
    const socket = yield* ChatSocket;
    if (!socket) return Stream.empty;

    return socket.events.pipe(
      Stream.map((event) => Message.Received({ event })),
      Stream.catch(() => Stream.make(Message.Disconnected())),
    );
  })),
);

// Stop waiting for the first item without closing the socket. A late reply can still arrive.
const openingTimeout = Subscription.make("ChatOpening",
  Stream.fromEffect(Effect.as(Effect.sleep("15 seconds"), Message.OpeningTimedOut())),
);

const NewId = Command.make("NewChatId", { args: { text: MessageText } }, ({ text }) =>
  Effect.sync(() => Message.CreatedId({ id: ChatId.make(crypto.randomUUID()), text })),
);

class Send extends Command.Service<Send>()("lad2/Send", {
  mode: "queue",
  args: { text: MessageText },
  error: Schema.Literal("Failed"),
}) {
  static readonly layer = this.toLayer(Effect.gen(function* () {
    const socket = yield* ChatSocket;

    return ({ text }) => socket === null
      ? Effect.fail("Failed" as const)
      : socket.send(text, { requestId: crypto.randomUUID() }).pipe(Effect.mapError(() => "Failed" as const));
  }));
}

class Stop extends Command.Service<Stop>()("lad2/Stop", {
  error: Schema.Literal("Failed"),
}) {
  static readonly layer = this.toLayer(Effect.gen(function* () {
    const socket = yield* ChatSocket;

    return () => socket === null
      ? Effect.fail("Failed" as const)
      : socket.interrupt.pipe(Effect.mapError(() => "Failed" as const));
  }));
}

const send = (text: string) => Send.make({ text }).pipe(
  Command.match({ onSuccess: () => Component.noop, onFailure: () => Message.SendFailed({ text }) }),
);

const stop = Stop.make().pipe(
  Command.match({ onSuccess: () => Component.noop, onFailure: () => Message.Failed() }),
);

const Copy = Command.make("CopyReply", { args: { id: Schema.String, text: Schema.String } }, ({ id, text }) =>
  Effect.tryPromise(() => navigator.clipboard.writeText(text)).pipe(
    Effect.match({ onSuccess: () => Message.Copied({ id }), onFailure: () => Component.noop }),
  ),
);

const ClearCopy = Command.make("ClearReplyCopy", { args: { id: Schema.String } }, ({ id }) =>
  Effect.as(Effect.sleep("2 seconds"), Message.ClearedCopy({ id })),
);

const goTo = (chatId: ChatId) => AppNavigation.Chat.push({ params: { chatId } }).pipe(Command.asNoop);

const failures = {
  max_tokens: "chat.tokenLimit",
  max_turn_requests: "chat.requestLimit",
  refusal: "chat.refusal",
  error: "chat.incomplete",
} as const;

const replyParts = (text: string, reasoning: string | undefined, live: boolean) => {
  const parts: ChatPart[] = [];
  if (reasoning) parts.push({ type: "reasoning", text: reasoning, state: live && !text ? "streaming" : "done" });
  if (text) parts.push({ type: "text", text });
  return parts;
};

export const ChatPageNoDeps = Html.component({
  name: "ChatPage",
  props: Schema.Struct({ chatId: Schema.NullOr(ChatId) }),
  events: ChatEvents,
  reads: { language: Language },
  model: Schema.Struct({
    scroll: MessageScrollerState,
    anchorIndex: Schema.NullOr(Schema.Number),
    draft: Schema.String,
    starting: Schema.Boolean,
    pending: Schema.Array(Schema.String),
    working: Schema.Boolean,
    failed: Schema.Boolean,
    offline: Schema.Boolean,
    timedOut: Schema.Boolean,
    stopReason: Schema.NullOr(StopReason),
    error: Schema.NullOr(Schema.String),
    usage: Schema.NullOr(SessionUsage),
    contextOpen: Schema.Boolean,
    open: Schema.Record(Schema.String, Schema.Boolean),
    items: Schema.Array(Item),
    live: Schema.NullOr(SessionLive),
    tip: Schema.NullOr(Schema.String),
    copied: Schema.NullOr(Schema.String),
  }),
  message: Message,
}).make({
  init: () => ({
    scroll: { start: false, end: false },
    anchorIndex: null,
    draft: "",
    starting: false,
    pending: [],
    working: false,
    failed: false,
    offline: false,
    timedOut: false,
    stopReason: null,
    error: null,
    usage: null,
    contextOpen: false,
    open: {},
    items: [],
    live: null,
    tip: null,
    copied: null,
  }),
  subscriptions: ({ props, model }) => {
    if (props.chatId === null || model.offline) return [];
    const chat = follow(props.chatId);
    return model.items.length === 0 && !model.timedOut ? [chat, openingTimeout] : [chat];
  },
  head: ({ reads }) => [Head.title(textsIn(reads.language)("chat.title"))],
  update: {
    Scrolled: ($, { scroll }) => $.evolve({ scroll }),
    ChangedDraft: ($, { draft }) => $.evolve({ draft }),

    // StartChat delivers the first message through ChatWork. Never send it again over the socket.
    ClickedSend: ($) => {
      const { draft, starting, items } = $.model;
      if ($.model.offline || starting || !Schema.is(MessageText)(draft)) return $.model;
      if ($.props.chatId === null) {
        return $.evolve({ starting: true, failed: false }).run(NewId.make({ text: draft }));
      }
      if (items.length === 0) return $.model;

      return $.evolve({
        draft: "", failed: false, stopReason: null, error: null,
        pending: (pending) => [...pending, draft],
      }).run(send(draft));
    },
    CreatedId: ($, { id, text }) => $.run(
      Lad2UI.StartChat.make({ input: { chatId: id, text }, commandId: id }).pipe(
        Command.match({ onSuccess: () => Message.Started({ id }), onFailure: () => Message.Failed() }),
      ),
    ),
    Started: ($, { id }) => $.run(goTo(id)),
    SendFailed: ($, { text }) => $.evolve({
      failed: true,
      draft: $.model.draft ? text + "\n" + $.model.draft : text,
      pending: (pending) => {
        const index = pending.indexOf(text);
        return index < 0 ? pending : pending.toSpliced(index, 1);
      },
    }),
    ClickedStop: ($) => $.run(stop),
    Failed: ($) => $.evolve({ starting: false, failed: true }),

    Disconnected: ($) => $.evolve({ offline: true, starting: false, working: false })
      .emit(ChatEvents.ChangedWorking({ working: false })),
    OpeningTimedOut: ($) => $.evolve({ timedOut: true }),

    Received: ($, { event }) => {
      switch (event.type) {
        case "status": {
          const working = event.status === "working";
          return $.evolve({
            working,
            stopReason: event.stopReason ?? null,
            error: event.error ?? null,
            usage: event.usage ?? $.model.usage,
            live: working ? $.model.live : null,
          }).emit(ChatEvents.ChangedWorking({ working }));
        }
        case "live":
          return $.evolve({ live: event });
        case "item": {
          const { item, seq } = event;
          if (item.type === "tool" || item.text === "") return $.model;

          // A queued follow-up can arrive after more items from the current reply.
          const pending = item.type === "user" ? $.model.pending.indexOf(item.text) : -1;
          const reasoning = item.type === "assistant" ? $.model.live?.reasoning : undefined;
          return $.evolve({
            ...(pending >= 0 && {
              anchorIndex: $.model.items.length,
              pending: $.model.pending.toSpliced(pending, 1),
            }),
            items: (items) => [...items, { seq, role: item.type, text: item.text, reasoning }],
            live: null,
          });
        }
      }
    },

    ToggledRow: ($, { id, open }) => $.evolve({ open: { ...$.model.open, [id]: open } }),
    ChangedContext: ($, { open }) => $.evolve({ contextOpen: open }),
    ChangedTip: ($, { tip }) => $.evolve({ tip }),
    ClickedCopy: ($, { id, text }) => $.run(Copy.make({ id, text })),
    Copied: ($, { id }) => $.evolve({ copied: id }).run(ClearCopy.make({ id })),
    ClearedCopy: ($, { id }) => $.model.copied === id ? $.evolve({ copied: null }) : $.model,
  },
  view: (h, model) => {
    const t = textsIn(h.reads.language);
    const current = h.props.chatId;
    const { live, stopReason, usage } = model;
    const messages: ChatMessage[] = model.items.map(({ seq, role, text, reasoning }) => ({
      id: String(seq), role, parts: replyParts(text, reasoning, false),
    }));

    if (live) {
      const parts = replyParts(live.text, live.reasoning, true);
      if (live.compaction) parts.push({ type: "data", name: "compaction", id: "context", data: live.compaction });
      if (parts.length > 0) messages.push({ id: "live", role: "assistant", parts });
    }

    // A turn can stop before the first word or after a partial reply.
    if (stopReason && stopReason !== "end_turn" && messages.length > 0) {
      const last = messages.at(-1)!;
      const end: ChatPart = stopReason === "cancelled"
        ? { type: "data", name: "stopped", id: "stopped", data: {} }
        : { type: "data", name: "error", id: "error", data: { message: model.error || t(failures[stopReason]) } };

      if (last.role === "assistant") {
        messages[messages.length - 1] = { ...last, parts: [...last.parts, end] };
      } else {
        messages.push({ id: "end", role: "assistant", parts: [end] });
      }
    }

    const opening = current !== null && messages.length === 0;
    // Pi sends the first live snapshot after replaying the stored items.
    const unavailable = opening && (model.timedOut || (live !== null && !model.working));
    const tooLong = model.draft.trim() !== "" && !Schema.is(MessageText)(model.draft);

    if (opening && (model.offline || unavailable)) {
      return h.div.class("flex flex-1 items-center justify-center p-6 text-center").children(
        h.p.attr("role", "alert").children(t(model.offline ? "chat.offline" : "chat.unavailable")),
      );
    }

    return Conversation<Message>(h, {
      t,
      current,
      empty: h.div.class("flex h-full flex-col items-center justify-center gap-2 p-6 text-center").children(
        h.h2.class("text-xl font-medium").children(t(opening ? "chat.opening" : "chat.heading")),
        !opening && h.p.class("text-sm text-muted-foreground").children(t("chat.description")),
      ),
      notice: [
        !model.offline && live?.notice && h.p.attr("role", "status").children(live.notice.title),
        (model.offline || model.failed) && h.p.attr("role", "alert").children(t(model.offline ? "chat.offline" : "aiChat.failed")),
        model.pending.length > 0 && h.p.attr("role", "status").class("text-sm text-muted-foreground").children(
          t("chat.pending", { total: model.pending.length }),
        ),
        tooLong && h.p.attr("role", "alert").children(t("chat.tooLong")),
      ],
      messages,
      anchorIndex: model.anchorIndex,
      streaming: (message) => !model.offline && message.id === "live",
      answering: model.working,
      allowQueue: true,
      rows: {
        isOpen: (id, initial) => model.open[id] ?? initial,
        toggle: (id, open) => Message.ToggledRow({ id, open }),
      },
      context: usage && usage.size > 0 ? {
        usage,
        open: model.contextOpen,
        onOpenChange: (open) => Message.ChangedContext({ open }),
      } : undefined,
      scroller: {
        state: model.scroll,
        onChange: (scroll) => Message.Scrolled({ scroll }),
        autoScroll: true,
        scrollPreviousItemPeek: 0,
      },
      actions: {
        tip: model.tip,
        onTip: (tip) => Message.ChangedTip({ tip }),
        copied: model.copied,
        onCopy: (message) => Message.ClickedCopy({ id: message.id, text: messageText(message) }),
      },
      draft: model.draft,
      disabled: model.offline || opening || model.starting || tooLong,
      placeholder: t("chat.placeholder"),
      waitingLabel: t("chat.generating"),
      onDraft: (draft) => Message.ChangedDraft({ draft }),
      onSend: Message.ClickedSend(),
      onStop: Message.ClickedStop(),
    });
  },
});

export { Message as ChatPageMessage };
export const ChatCommands = Layer.mergeAll(Lad2UI.layer, Send.layer, Stop.layer);

export const ChatPage = Component.provide(ChatPageNoDeps, ({ chatId }) =>
  ChatCommands.pipe(Layer.provideMerge(ChatSocket.layer(chatId))),
);
