import * as Domain from "@alchemy.run/domain";
import { Session } from "../Session.middleware.ts";
import { UserId } from "../User.id.ts";
import { ChatId } from "./Chat.id.ts";

export class ChatDeleted extends Domain.Event("ChatDeleted", {
  owner: UserId,
  chatId: ChatId,
}) {}

export class DeleteChat extends Domain.Command(
  "DeleteChat",
  {
    middleware: [Session],
    input: { chatId: ChatId },
    events: [ChatDeleted],
    rejects: [],
  },
  { description: "Delete one of your chats and its assistant session." },
) {}
