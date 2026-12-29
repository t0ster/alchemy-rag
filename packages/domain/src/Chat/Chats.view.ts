import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { CurrentUser } from "../CurrentUser.context.ts";
import { Session } from "../Session.middleware.ts";
import { UserId } from "../User.id.ts";
import { Chat } from "./Chat.aggregate.ts";
import { ChatId } from "./Chat.id.ts";
import { titleOf } from "./Message.ts";

/** Someone asked for another person's chats. */
export class NotYourChats extends Domain.Rejection("NotYourChats") {}

export class Chats extends Domain.View(
  "Chats",
  {
    from: [Chat],
    // One list per person, filed under whoever started each chat.
    key: UserId,
    keyOf: {
      ChatStarted: ({ event }) => event.owner,
      ChatRenamed: ({ event }) => event.owner,
      ChatDeleted: ({ event }) => event.owner,
    },
    middleware: [Session],
    rejects: [NotYourChats],
    state: Schema.Struct({
      chats: Schema.Array(Schema.Struct({ chatId: ChatId, title: Schema.String })),
    }),
    initial: { chats: [] },
    evolve: {
      ChatStarted: (list, e) => ({ chats: [{ chatId: e.chatId, title: titleOf(e.text) }, ...list.chats] }),
      ChatRenamed: (list, e) => ({
        chats: list.chats.map((chat) => chat.chatId === e.chatId ? { ...chat, title: e.title } : chat),
      }),
      ChatDeleted: (list, e) => ({ chats: list.chats.filter((chat) => chat.chatId !== e.chatId) }),
    },
  },
  { description: "Your chats, newest first: what the sidebar lists." },
) {}

/** Only you may read your list. */
export const ChatsLive = Chats.toLayer(
  Effect.succeed(
    Effect.fn(function* ({ key }) {
      if (key !== (yield* CurrentUser).userId) return yield* new NotYourChats();
    }),
  ),
);
