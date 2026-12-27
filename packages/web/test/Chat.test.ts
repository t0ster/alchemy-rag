import type { SessionEvent } from "@alchemy.run/ai/Session";
import * as SessionClient from "@alchemy.run/ai/SessionClient";
import { expect, it } from "@effect/vitest";
import { ChatId } from "@lad2/domain/Chat/Chat.id";
import { UserId } from "@lad2/domain/User.id";
import { Effect, Layer, Queue, Schema, Stream } from "effect";
import { TestClock } from "effect/testing";
import { Component, Router, Subscription } from "effect/ui";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay, HtmlScene } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { Language, SaveLanguage } from "#language/components/Language";
import { Shell } from "#components/Shell";
import { FollowMessages } from "#components/ui/message-scroller";
import { ChatCommands, ChatEvents, ChatPageMessage, ChatPageNoDeps, ChatSocket } from "#pages/Chat";
import { AppRoute } from "#routes";
import { Client } from "./Client.ts";

const userId = UserId.make("ann");
const chatId = ChatId.make("8f14e45f-ceea-467a-9575-7b0a3d4f1c2e");
const box = HtmlLocator.role("textbox", { name: "Message" });
const send = HtmlLocator.role("button", { name: "Send" });
const log = HtmlLocator.role("log");

// A parent supplies the account slot, as App does on the site.
const Page = Html.component({
  name: "Page",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => Shell(h, {
    props: { userId, route: AppRoute.NewChat() },
    slots: { account: "Ann" },
  }),
});

const App = Component.provide(Page, [
  { provider: Language, props: () => ({ initial: "en" as const }) },
  SaveLanguage.layer,
]);

const world = (history = Router.memoryHistory("/chat")) =>
  Layer.merge(Client, Router.memory({ routes: AppRoute, history })).pipe(Layer.provideMerge(TestHost.layer()));

it.effect("the first message starts a chat and opens its address", () => {
  const history = Router.memoryHistory("/chat");
  return Effect.gen(function* () {
    const play = yield* HtmlPlay.make(App, {});
    yield* play.expect(send).toBeDisabled();
    yield* play.type(box, "Hello");
    yield* play.click(send);

    yield* play.expect(HtmlLocator.role("button", { name: "Hello" })).toExist();
    expect(history.entries()).toEqual(["/chat", expect.stringMatching(/^\/chat\/[a-f0-9-]{36}$/)]);
  }).pipe(Effect.scoped, Effect.provide(world(history)));
});

const openChat = Effect.gen(function* () {
  const events = yield* Queue.unbounded<SessionEvent, SessionClient.SessionSocketClosed>();
  const sent: string[] = [];
  let interrupted = false;
  const socket = Layer.succeed(ChatSocket, {
    events: Stream.fromQueue(events),
    send: (text) => Effect.sync(() => void sent.push(text)),
    interrupt: Effect.sync(() => { interrupted = true; }),
    steer: () => Effect.die("unexpected steer"),
    withdraw: () => Effect.die("unexpected withdraw"),
  });
  const Chat = Component.provide(ChatPageNoDeps, [
    { provider: Language, props: () => ({ initial: "en" as const }) },
    SaveLanguage.layer,
    ChatCommands.pipe(Layer.provideMerge(socket)),
  ]);

  const play = yield* HtmlPlay.make(Chat, { chatId });
  return { play, events, sent, interrupted: () => interrupted };
});

it.effect("resumes a streamed reply and sends only the follow-up on the socket", () =>
  Effect.gen(function* () {
    const { play, events, sent } = yield* openChat;
    yield* play.type(box, "More");
    yield* play.expect(send).toBeDisabled();

    yield* Queue.offer(events, { type: "status", status: "working", queued: [] });
    yield* Queue.offer(events, { type: "item", seq: 1, item: { type: "user", text: "Hello" } });
    yield* play.expect(log).toHaveText(/Generating response…/);

    yield* Queue.offer(events, { type: "live", text: "Wel", tools: [] });
    yield* play.expect(log).toHaveText(/Hello.*Wel/s);

    // On reconnect the status comes first, then only the items missed while away.
    yield* Queue.offer(events, { type: "status", status: "idle", queued: [] });
    yield* Queue.offer(events, { type: "item", seq: 2, item: { type: "assistant", text: "Welcome", toolCalls: [] } });
    yield* Queue.offer(events, { type: "live", text: "", tools: [] });

    yield* play.expect(log).toHaveText(/Hello[^W]*Welcome/s);
    yield* play.expect(box).toHaveValue("More");
    yield* play.expect(send).toBeEnabled();
    yield* play.click(send);

    expect(sent).toEqual(["More"]);
    yield* play.expect(box).toHaveValue("");
  }).pipe(Effect.scoped, Effect.provide(world())),
);

it.effect("shows the stop notice with the partial answer in the transcript", () =>
  Effect.gen(function* () {
    const { play, events, interrupted } = yield* openChat;
    yield* Queue.offer(events, { type: "item", seq: 1, item: { type: "user", text: "Write a poem" } });
    yield* Queue.offer(events, { type: "status", status: "working", queued: [] });
    yield* Queue.offer(events, { type: "live", text: "The rain", tools: [] });
    yield* play.expect(log).toHaveText(/The rain/);
    yield* play.click(HtmlLocator.role("button", { name: "Stop" }));
    expect(interrupted()).toBe(true);

    yield* Queue.offer(events, { type: "item", seq: 2, item: { type: "assistant", text: "The rain", toolCalls: [] } });
    yield* Queue.offer(events, { type: "status", status: "idle", stopReason: "cancelled", queued: [] });
    yield* play.expect(log).toHaveText(/The rain.*You stopped this reply[.]/s);
  }).pipe(Effect.scoped, Effect.provide(world())),
);

const chat = Subscription.keyOf("Chat", chatId);
const received = (event: SessionEvent) => ChatPageMessage.Received({ event });
const hello = received({ type: "item", seq: 1, item: { type: "user", text: "Hello" } });

it.effect("shows compaction and thinking while working, then the reported context usage", () =>
  Effect.gen(function* () {
    const scene = yield* HtmlScene.make(ChatPageNoDeps, { chatId });
    scene.shared(Language, "en")
      .subscription(chat, hello)
      .expectMount(FollowMessages({ autoScroll: true, peek: 0 }))
      .subscription(chat, received({ type: "status", status: "working", queued: [] }))
      .emitted(ChatEvents.ChangedWorking({ working: true }))
      .subscription(chat, received({ type: "live", text: "", tools: [], compaction: { status: "in_progress" } }))
      .expect(log).toHaveText(/Compacting context…/)
      .subscription(chat, received({ type: "live", text: "", tools: [], reasoning: "Checking the totals" }))
      .expect(log).toHaveText(/Thinking.*Checking the totals/s)
      .subscription(chat, received({ type: "item", seq: 2, item: { type: "assistant", text: "Correct", toolCalls: [] } }))
      .subscription(chat, received({ type: "status", status: "idle", queued: [], usage: { used: 118, size: 128000 } }))
      .emitted(ChatEvents.ChangedWorking({ working: false }))
      .expect(log).toHaveText(/Thought.*Correct/s)
      .expect(HtmlLocator.role("button", { name: "<1% context" })).toExist();
  }),
);

it.effect("shows a failed turn even before the first word", () =>
  Effect.gen(function* () {
    const scene = yield* HtmlScene.make(ChatPageNoDeps, { chatId });
    scene.shared(Language, "en")
      .subscription(chat, hello)
      .expectMount(FollowMessages({ autoScroll: true, peek: 0 }))
      .subscription(chat, received({ type: "status", status: "idle", queued: [], stopReason: "error", error: "Model unavailable" }))
      .emitted(ChatEvents.ChangedWorking({ working: false }))
      .expect(log).toHaveText(/Something went wrong.*Model unavailable/s)
      .type(box, "Try again")
      .expect(send).toBeEnabled();
  }),
);

it.effect("reports an empty replay or a timeout and accepts late history", () =>
  Effect.gen(function* () {
    const missing = yield* openChat;
    yield* Queue.offer(missing.events, { type: "status", status: "idle", queued: [] });
    yield* Queue.offer(missing.events, { type: "live", text: "", tools: [] });
    yield* missing.play.expect(HtmlLocator.role("alert")).toHaveText(/Couldn’t load this chat/);

    const { play, events } = yield* openChat;
    yield* TestClock.adjust("15 seconds");
    yield* play.expect(HtmlLocator.role("alert")).toHaveText(/Couldn’t load this chat/);
    yield* Queue.offer(events, { type: "item", seq: 1, item: { type: "user", text: "Hello" } });
    yield* play.expect(log).toHaveText(/Hello/);
    yield* play.expect(HtmlLocator.role("alert")).toBeAbsent();
  }).pipe(Effect.scoped, Effect.provide(world())),
);

it.effect("keeps the thread and draft when the socket gives up reconnecting", () =>
  Effect.gen(function* () {
    const { play, events } = yield* openChat;
    yield* Queue.offer(events, { type: "item", seq: 1, item: { type: "user", text: "Hello" } });
    yield* Queue.offer(events, { type: "status", status: "working", queued: [] });
    yield* Queue.offer(events, { type: "live", text: "Welcome", tools: [] });
    yield* play.type(box, "More");

    const closed = new SessionClient.SessionSocketClosed({ code: 1006, reason: "" });
    yield* Queue.fail(events, closed);

    yield* play.expect(HtmlLocator.role("alert")).toHaveText(/Couldn’t connect/);
    yield* play.expect(log).toHaveText(/Welcome/);
    yield* play.expect(box).toHaveValue("More");
    yield* play.expect(send).toBeDisabled();
  }).pipe(Effect.scoped, Effect.provide(world())),
);
