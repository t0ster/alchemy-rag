import { Assistant } from "@lad2/domain/Assistant.process";
import { Chat } from "@lad2/domain/Chat/Chat.aggregate";
import { ChatId, chatKey } from "@lad2/domain/Chat/Chat.id";
import { UserId } from "@lad2/domain/User.id";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import type { HttpServerRequest } from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Schema from "effect/Schema";
import { Auth } from "./Auth.ts";

/** Opens a WebSocket to the signed-in user's chat at /api/chats/<chatId>. */
export const makeChatRoute = Effect.gen(function* () {
  const auth = yield* Auth;
  const chats = yield* Chat;
  const assistant = yield* Assistant;

  // A browser can send the login cookie even when another site opens the socket.
  const siteUrl = yield* Config.String("SITE_URL");
  const origins = [new URL(siteUrl).origin];

  return Effect.fn(function* (request: HttpServerRequest, id: string) {
    if (request.method !== "GET" || !Schema.is(ChatId)(id)) {
      return HttpServerResponse.empty({ status: 404 });
    }

    const authSession = yield* auth.getSession(new Headers(Object.entries(request.headers)));
    if (!authSession) return HttpServerResponse.empty({ status: 401 });

    // Use the same key as StartChat, with the owner taken only from the login.
    const key = chatKey(UserId.make(authSession.user.id), id);
    const state = yield* chats.get(Chat.ref(key));
    if (state._tag !== "Started") return HttpServerResponse.empty({ status: 404 });

    const chat = assistant.get(key);
    return yield* chat.serve(request, { origins, allow: ["send", "steer", "interrupt"] });
  }, Effect.orDie);
});
