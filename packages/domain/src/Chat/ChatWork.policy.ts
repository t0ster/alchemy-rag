import * as Domain from "@alchemy.run/domain";
import { Chat } from "./Chat.aggregate.ts";
import { ChatStarted } from "./StartChat.command.ts";

/** Whenever a chat starts, its first message goes to the chat's assistant: see `ChatWork.live.ts`. */
export class ChatWork extends Domain.Policy("ChatWork", {
  from: Chat,
  on: [ChatStarted],
}) {}
