import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { CurrentUser } from "../CurrentUser.context.ts";
import { ChatKey, chatKey } from "./Chat.id.ts";
import { ChatAlreadyStarted, ChatStarted, StartChat } from "./StartChat.command.ts";

/**
 * One person's chat. The model keeps only that it was started, and how; the conversation itself is
 * the assistant's.
 */
export class Chat extends Domain.Aggregate("Chat", {
  id: ChatKey,
  state: Schema.Union([Schema.TaggedStruct("NotStarted", {}), Schema.TaggedStruct("Started", {})]),
  initial: { _tag: "NotStarted" },
  transitions: {
    // Starting a chat that already started records nothing.
    StartsOnce: ({ before, events }) => before._tag === "NotStarted" || events.length === 0,
  },
  commands: [StartChat],
  // Under the sender's own id: a command can only ever reach a chat of whoever sent it.
  keyOf: Effect.fn(function* (command) {
    return chatKey((yield* CurrentUser).userId, command.chatId);
  }),
  decide: {
    StartChat: Effect.fn(function* (chat, { chatId, text }) {
      if (chat._tag === "Started") return yield* new ChatAlreadyStarted();
      const { userId } = yield* CurrentUser;
      return [new ChatStarted({ owner: userId, chatId, text })];
    }),
  },
  evolve: {
    ChatStarted: () => ({ _tag: "Started" as const }),
  },
}) {}
