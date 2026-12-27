import * as Domain from "@alchemy.run/domain";
import { Session } from "../Session.middleware.ts";
import { UserId } from "../User.id.ts";
import { ChatId } from "./Chat.id.ts";
import { MessageText } from "./Message.ts";

/** A person started a chat. `text` is its first message, as they wrote it. */
export class ChatStarted extends Domain.Event("ChatStarted", {
  owner: UserId,
  chatId: ChatId,
  text: MessageText,
}) {}

export class ChatAlreadyStarted extends Domain.Rejection("ChatAlreadyStarted") {}

export class StartChat extends Domain.Command(
  "StartChat",
  {
    middleware: [Session],
    input: { chatId: ChatId, text: MessageText },
    events: [ChatStarted],
    rejects: [ChatAlreadyStarted],
  },
  { description: "Start a chat of your own with its first message." },
) {}
