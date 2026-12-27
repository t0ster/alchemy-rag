import * as Domain from "@alchemy.run/domain";
import * as Layer from "effect/Layer";
import { Chat } from "./Chat/Chat.aggregate.ts";
import { Chats, ChatsLive } from "./Chat/Chats.view.ts";
import { ChatWork } from "./Chat/ChatWork.policy.ts";
import { Counter } from "./Counter/Counter.aggregate.ts";
import { CounterTotal, CounterTotalLive } from "./Counter/CounterTotal.view.ts";

export class Lad2 extends Domain.Model("Lad2", {
  aggregates: [Counter, Chat],
  views: [CounterTotal, Chats],
  policies: [ChatWork],
}) {}

/**
 * Who may read each view. A host adds `ChatWorkLive` from `Chat/ChatWork.live.ts`: it holds the
 * `Assistant`, so it stays out of this file, which the page imports.
 */
export const Lad2Handlers = Layer.mergeAll(CounterTotalLive, ChatsLive);
