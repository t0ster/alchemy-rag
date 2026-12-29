import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { Session } from "../Session.middleware.ts";
import { UserId } from "../User.id.ts";
import { ChatId } from "./Chat.id.ts";

const ChatTitle = Schema.String.check(Schema.isTrimmed(), Schema.isMinLength(1), Schema.isMaxLength(100)).annotate({
  examples: ["Baking bread"],
});

export class ChatRenamed extends Domain.Event("ChatRenamed", {
  owner: UserId,
  chatId: ChatId,
  title: ChatTitle,
}) {}

export class ChatNotStarted extends Domain.Rejection("ChatNotStarted") {}

export class RenameChat extends Domain.Command(
  "RenameChat",
  {
    middleware: [Session],
    input: { chatId: ChatId, title: ChatTitle },
    events: [ChatRenamed],
    rejects: [ChatNotStarted],
  },
  { description: "Rename one of your chats." },
) {}
