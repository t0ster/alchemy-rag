import { Story } from "@alchemy.run/domain/Story";
import { it } from "@effect/vitest";
import { Chat } from "../src/Chat/Chat.aggregate.ts";
import { ChatId, chatKey } from "../src/Chat/Chat.id.ts";
import { Chats } from "../src/Chat/Chats.view.ts";
import { ChatDeleted, DeleteChat } from "../src/Chat/DeleteChat.command.ts";
import { ChatNotStarted, ChatRenamed, RenameChat } from "../src/Chat/RenameChat.command.ts";
import { ChatAlreadyStarted, ChatStarted, StartChat } from "../src/Chat/StartChat.command.ts";
import { CurrentUser } from "../src/CurrentUser.context.ts";
import { UserId } from "../src/User.id.ts";
import { story } from "./Lad2.ts";

const ann = UserId.make("ann");
const bob = UserId.make("bob");
const asAnn = Story.provide(CurrentUser, { userId: ann });
const asBob = Story.provide(CurrentUser, { userId: bob });
const first = ChatId.make("8f14e45f-ceea-467a-9575-7b0a3d4f1c2e");
const second = ChatId.make("c9f0f895-fb98-4b91-8f3c-2a7d5e6b1a40");

/** A chat someone started, with its first message. */
const started = (owner: UserId, chatId: ChatId, text: string) =>
  [Chat.ref(chatKey(owner, chatId)), new ChatStarted({ owner, chatId, text })] as const;

it.effect("starts a chat with its first message, filed under whoever sent it", () =>
  story(
    asAnn,
    Story.when(new StartChat({ chatId: first, text: "How do I bake bread?" })),
    Story.then(...started(ann, first, "How do I bake bread?")),
    Story.view(Chats, ann, { chats: [{ chatId: first, title: "How do I bake bread?" }] }),
  ),
);

it.effect("lists your chats newest first", () =>
  story(
    Story.given(...started(ann, first, "Bread")),
    Story.given(...started(ann, second, "Cake")),
    Story.view(Chats, ann, {
      chats: [
        { chatId: second, title: "Cake" },
        { chatId: first, title: "Bread" },
      ],
    }),
  ),
);

it.effect("refuses to start the same chat twice", () =>
  story(
    asAnn,
    Story.given(...started(ann, first, "Bread")),
    Story.when(new StartChat({ chatId: first, text: "Cake" })),
    Story.rejected(new ChatAlreadyStarted()),
  ),
);

it.effect("keeps each person's chats apart, even under the same chat id", () =>
  story(
    Story.given(...started(ann, first, "Ann's question")),
    asBob,
    Story.when(new StartChat({ chatId: first, text: "Bob's question" })),
    Story.then(...started(bob, first, "Bob's question")),
    Story.view(Chats, ann, { chats: [{ chatId: first, title: "Ann's question" }] }),
    Story.view(Chats, bob, { chats: [{ chatId: first, title: "Bob's question" }] }),
  ),
);

it.effect("renames a chat without moving it", () =>
  story(
    asAnn,
    Story.given(...started(ann, first, "Bread")),
    Story.given(...started(ann, second, "Cake")),
    Story.when(new RenameChat({ chatId: first, title: "Sourdough" })),
    Story.then(Chat.ref(chatKey(ann, first)), new ChatRenamed({ owner: ann, chatId: first, title: "Sourdough" })),
    Story.view(Chats, ann, {
      chats: [
        { chatId: second, title: "Cake" },
        { chatId: first, title: "Sourdough" },
      ],
    }),
  ),
);

it.effect("cannot rename another person's chat", () =>
  story(
    asBob,
    Story.given(...started(ann, first, "Bread")),
    Story.when(new RenameChat({ chatId: first, title: "Cake" })),
    Story.rejected(new ChatNotStarted()),
  ),
);

it.effect("deletes only the caller's chat even when someone else uses the same id", () =>
  story(
    asAnn,
    Story.given(...started(ann, first, "Bread")),
    Story.given(...started(bob, first, "Cake")),
    Story.when(new DeleteChat({ chatId: first })),
    Story.then(Chat.ref(chatKey(ann, first)), new ChatDeleted({ owner: ann, chatId: first })),
    Story.view(Chats, ann, { chats: [] }),
    Story.view(Chats, bob, { chats: [{ chatId: first, title: "Cake" }] }),
  ),
);

it.effect("a deleted chat cannot be started again", () =>
  story(
    asAnn,
    Story.given(...started(ann, first, "Bread")),
    Story.given(Chat.ref(chatKey(ann, first)), new ChatDeleted({ owner: ann, chatId: first })),
    Story.when(new StartChat({ chatId: first, text: "Cake" })),
    Story.rejected(new ChatAlreadyStarted()),
  ),
);
