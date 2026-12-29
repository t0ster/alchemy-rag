import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { CurrentUser } from "../CurrentUser.context.ts";
import { ChatKey, chatKey } from "./Chat.id.ts";
import { ChatDeleted, DeleteChat } from "./DeleteChat.command.ts";
import { ChatNotStarted, ChatRenamed, RenameChat } from "./RenameChat.command.ts";
import { ChatAlreadyStarted, ChatStarted, StartChat } from "./StartChat.command.ts";

/** The chat owns its lifecycle. The assistant owns the conversation. */
export class Chat extends Domain.Aggregate("Chat", {
  id: ChatKey,
  state: Schema.Union([
    Schema.TaggedStruct("NotStarted", {}),
    Schema.TaggedStruct("Started", {}),
    Schema.TaggedStruct("Deleted", {}),
  ]),
  initial: { _tag: "NotStarted" },
  transitions: {
    // Starting a chat that already started records nothing.
    StartsOnce: ({ before, events }) =>
      before._tag === "NotStarted" || events.every((event) => event._tag !== "ChatStarted"),
  },
  commands: [StartChat, RenameChat, DeleteChat],
  // Under the sender's own id: a command can only ever reach a chat of whoever sent it.
  keyOf: Effect.fn(function* (command) {
    return chatKey((yield* CurrentUser).userId, command.chatId);
  }),
  decide: {
    StartChat: Effect.fn(function* (chat, { chatId, text }) {
      if (chat._tag !== "NotStarted") return yield* new ChatAlreadyStarted();
      const { userId } = yield* CurrentUser;
      return [new ChatStarted({ owner: userId, chatId, text })];
    }),
    RenameChat: Effect.fn(function* (chat, { chatId, title }) {
      if (chat._tag !== "Started") return yield* new ChatNotStarted();
      const { userId } = yield* CurrentUser;
      return [new ChatRenamed({ owner: userId, chatId, title })];
    }),
    DeleteChat: Effect.fn(function* (chat, { chatId }) {
      if (chat._tag !== "Started") return [];
      const { userId } = yield* CurrentUser;
      return [new ChatDeleted({ owner: userId, chatId })];
    }),
  },
  evolve: {
    ChatDeleted: () => ({ _tag: "Deleted" as const }),
    ChatRenamed: (chat) => chat,
    ChatStarted: () => ({ _tag: "Started" as const }),
  },
}) {}
