import * as Domain from "@alchemy.run/domain";
import { Chat } from "./Chat.aggregate.ts";
import { ChatDeleted } from "./DeleteChat.command.ts";
import { ChatStarted } from "./StartChat.command.ts";

/** Start and delete the assistant session in the chat's event order. */
export class ChatWork extends Domain.Policy("ChatWork", {
  from: Chat,
  on: [ChatStarted, ChatDeleted],
}) {}
