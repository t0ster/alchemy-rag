import { expect, it } from "@effect/vitest";
import { Assistant } from "@lad2/domain/Assistant.process";
import { AssistantIdle } from "@lad2/domain/testing";
import { RuntimeContext } from "alchemy";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { fromWeb } from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import { Auth } from "../src/Auth.ts";
import { makeChatRoute } from "../src/ChatRoute.ts";

const chatId = "8f14e45f-ceea-467a-9575-7b0a3d4f1c2e";
const env = { SITE_URL: "https://lad2.test:8443/" };

// The cookie names the user directly. Auth.test.ts covers real login cookies.
const AuthTest = Layer.succeed(Auth, {
  fetch: Effect.die("unexpected auth route"),
  getSession: (headers) => {
    const user = headers.get("cookie");
    return Effect.succeed(user ? { user: { id: user, name: user } } : null);
  },
});

// Return the selected session key in a test header instead of opening a real socket.
const AssistantTest = Layer.effect(
  Assistant,
  Effect.gen(function* () {
    const assistant = yield* Assistant;
    return {
      ...assistant,
      get: (key) => ({
        ...assistant.get(key),
        serve: (request, options) => {
          expect(request.headers.upgrade).toBe("websocket");
          expect(options?.allow).toEqual(["send", "steer", "interrupt"]);
          expect(options?.origins).toEqual(["https://lad2.test:8443"]);

          return Effect.succeed(HttpServerResponse.empty({ headers: { "x-chat-key": key } }));
        },
      }),
    };
  }),
).pipe(Layer.provide(AssistantIdle));

const World = Layer.mergeAll(AuthTest, AssistantTest, ConfigProvider.layer(ConfigProvider.fromUnknown(env)));

const connect = Effect.fn(function* (id: string, cookie = "", method = "GET") {
  const chat = yield* makeChatRoute;
  const request = new Request(new URL(`/api/chats/${id}`, env.SITE_URL), {
    method,
    headers: { cookie, upgrade: "websocket" },
  });

  return yield* chat(fromWeb(request), id);
}, Effect.provide(RuntimeContext.phantom));

it.live("a chat needs a login", () =>
  Effect.gen(function* () {
    expect((yield* connect(chatId)).status).toBe(401);
  }).pipe(Effect.scoped, Effect.provide(World)),
);

it.live("only GET with a single chat id reaches the assistant", () =>
  Effect.gen(function* () {
    expect((yield* connect("bad", "ann")).status).toBe(404);
    expect((yield* connect(`${chatId}/extra`, "ann")).status).toBe(404);
    expect((yield* connect(chatId, "ann", "POST")).status).toBe(404);
  }).pipe(Effect.scoped, Effect.provide(World)),
);

it.live("two users with the same chat id reach separate sessions", () =>
  Effect.gen(function* () {
    const ann = yield* connect(chatId, "ann");
    const bob = yield* connect(chatId, "bob");

    expect(ann.headers["x-chat-key"]).toBe(`ann/${chatId}`);
    expect(bob.headers["x-chat-key"]).toBe(`bob/${chatId}`);
  }).pipe(Effect.scoped, Effect.provide(World)),
);
