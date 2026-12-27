import * as Schema from "effect/Schema";
import type { UserId } from "../User.id.ts";

/** A chat, by the id the page makes for it when its first message is sent: a UUID, so never a "/". */
export const ChatId = Schema.String.check(Schema.isUUID())
  .annotate({ examples: ["8f14e45f-ceea-467a-9575-7b0a3d4f1c2e"] })
  .pipe(Schema.brand("ChatId"));
export type ChatId = typeof ChatId.Type;

/** One person's chat: `<userId>/<chatId>`. */
export const ChatKey = Schema.TemplateLiteral([Schema.String, "/", Schema.String]);
export type ChatKey = typeof ChatKey.Type;

/** The key of a person's chat. Two people may use the same chat id: each gets their own chat. */
export const chatKey = (owner: UserId, chatId: ChatId): ChatKey => `${owner}/${chatId}`;
