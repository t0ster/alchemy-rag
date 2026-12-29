import * as DomainEffectUI from "@alchemy.run/domain/EffectUI";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import * as Option from "effect/Option";

export const Lad2UI = DomainEffectUI.make(Lad2Api, {
  commands: {
    RenameChat: {
      // Only the signed-in user's Chats view can load. Sign-out reloads the app.
      optimistic: ({ input }, queries) => [
        queries.Chats.patchAll((snapshot) => ({
          ...snapshot,
          state: Option.map(snapshot.state, (list) => ({
            chats: list.chats.map((chat) => chat.chatId === input.chatId ? { ...chat, title: input.title } : chat),
          })),
        })),
      ],
    },
    DeleteChat: {
      optimistic: ({ input }, queries) => [
        queries.Chats.patchAll((snapshot) => ({
          ...snapshot,
          state: Option.map(snapshot.state, (list) => ({
            chats: list.chats.filter((chat) => chat.chatId !== input.chatId),
          })),
        })),
      ],
    },
  },
});
