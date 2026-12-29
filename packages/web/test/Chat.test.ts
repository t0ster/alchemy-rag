import type { SessionEvent } from "@alchemy.run/ai/Session";
import * as SessionClient from "@alchemy.run/ai/SessionClient";
import { expect, it } from "@effect/vitest";
import { ChatId } from "@lad2/domain/Chat/Chat.id";
import { CurrentUser } from "@lad2/domain/CurrentUser.context";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import { Session, Unauthorized } from "@lad2/domain/Session.middleware";
import { Lad2Test } from "@lad2/domain/testing";
import { UserId } from "@lad2/domain/User.id";
import { Effect, Layer, Queue, Schema, Stream } from "effect";
import { TestClock } from "effect/testing";
import { Component, Router, Subscription } from "effect/ui";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay, HtmlScene } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";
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
  props: Schema.Struct({ route: Schema.optional(AppRoute) }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => Shell(h, {
    props: { userId, route: h.props.route ?? AppRoute.NewChat() },
    slots: { account: "Ann" },
  }),
});

const App = Component.provide(Page, [
  { provider: Language, props: () => ({ initial: "en" as const }) },
  SaveLanguage.layer,
]);

const world = (history = Router.memoryHistory("/chat"), client = Client) =>
  Layer.merge(client, Router.memory({ routes: AppRoute, history })).pipe(Layer.provideMerge(TestHost.layer()));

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

it.effect("renames a sidebar chat through the live Chats view", () =>
  Effect.gen(function* () {
    const play = yield* HtmlPlay.make(App, {});
    yield* play.type(box, "Hello");
    yield* play.click(send);
    yield* play.click(HtmlLocator.role("button", { name: "Actions for Hello" }));
    yield* play.expect(HtmlLocator.role("menuitem", { name: "Archive" })).toBeAbsent();
    yield* play.click(HtmlLocator.role("menuitem", { name: "Rename" }));

    const title = HtmlLocator.role("textbox", { name: "Chat title" });
    yield* play.focus(title);
    yield* play.type(title, "  Greetings  ");
    yield* play.press("Enter");
    yield* play.expect(HtmlLocator.role("button", { name: "Greetings" })).toExist();
    yield* play.expect(HtmlLocator.role("button", { name: "Hello" })).toBeAbsent();
  }).pipe(Effect.scoped, Effect.provide(world())),
);

const expiringClient = () => {
  let expired = false;
  const client = Lad2Api.layerClientInProcess.pipe(
    Layer.provide(Lad2Test),
    Layer.provide(Layer.succeed(Session, (effect) => expired
      ? Effect.delay(Effect.fail(new Unauthorized()), "1 second")
      : Effect.provideService(effect, CurrentUser, { userId }))),
  );

  return { client, expire: () => { expired = true; } };
};

it.effect("shows the new title immediately and restores the old one if the session expires", () => {
  const { client, expire } = expiringClient();
  return Effect.gen(function* () {
    const play = yield* HtmlPlay.make(App, {});
    yield* play.type(box, "Hello");
    yield* play.click(send);
    yield* play.click(HtmlLocator.role("button", { name: "Actions for Hello" }));
    yield* play.click(HtmlLocator.role("menuitem", { name: "Rename" }));
    const title = HtmlLocator.role("textbox", { name: "Chat title" });
    yield* play.focus(title);
    yield* play.type(title, "Greetings");
    expire();
    yield* play.press("Enter");
    yield* play.expect(HtmlLocator.role("button", { name: "Greetings" })).toExist();

    yield* TestClock.adjust("1 second");
    yield* play.expect(HtmlLocator.role("button", { name: "Hello" })).toExist();
    yield* play.expect(HtmlLocator.role("alert")).toHaveText("Could not rename the chat. Try again.");
  }).pipe(Effect.scoped, Effect.provide(world(undefined, client)));
});

it.effect("cancel keeps the chat and deleting from the sidebar preserves a new draft", () => {
  const history = Router.memoryHistory("/chat");
  return Effect.gen(function* () {
    const client = yield* Lad2Api.Client;
    yield* client.StartChat({ chatId, text: "Hello" });
    const play = yield* HtmlPlay.make(App, {});
    yield* play.type(box, "Draft");
    for (const choice of ["Cancel", "Delete"]) {
      yield* play.click(HtmlLocator.role("button", { name: "Actions for Hello" }));
      yield* play.click(HtmlLocator.role("menuitem", { name: "Delete" }));
      yield* play.click(HtmlLocator.role("button", { name: choice }));
    }
    yield* play.expect(HtmlLocator.role("button", { name: "Hello" })).toBeAbsent();
    yield* play.expect(box).toHaveValue("Draft");
    expect(history.entries()).toEqual(["/chat"]);
  }).pipe(Effect.scoped, Effect.provide(world(history)));
});

it.effect("deleting the open chat replaces its address with New chat", () => {
  const history = Router.memoryHistory(`/chat/${chatId}`);
  return Effect.gen(function* () {
    const client = yield* Lad2Api.Client;
    yield* client.StartChat({ chatId, text: "Hello" });
    const play = yield* HtmlPlay.make(App, { route: AppRoute.Chat({ params: { chatId } }) });
    yield* play.click(HtmlLocator.role("button", { name: "Chat menu" }));
    yield* play.click(HtmlLocator.role("menuitem", { name: "Delete" }));
    yield* play.click(HtmlLocator.role("button", { name: "Delete" }));
    expect(history.entries()).toEqual(["/chat"]);
  }).pipe(Effect.scoped, Effect.provide(world(history)));
});

it.effect("restores the sidebar entry when deletion fails", () => {
  const { client, expire } = expiringClient();
  return Effect.gen(function* () {
    const api = yield* Lad2Api.Client;
    yield* api.StartChat({ chatId, text: "Hello" });
    const play = yield* HtmlPlay.make(App, {});
    yield* play.click(HtmlLocator.role("button", { name: "Actions for Hello" }));
    yield* play.click(HtmlLocator.role("menuitem", { name: "Delete" }));
    expire();
    yield* play.click(HtmlLocator.role("button", { name: "Delete" }));
    yield* play.expect(HtmlLocator.role("button", { name: "Hello" })).toBeAbsent();

    yield* TestClock.adjust("1 second");
    yield* play.expect(HtmlLocator.role("button", { name: "Hello" })).toExist();
    yield* play.expect(HtmlLocator.role("alert")).toHaveText("Could not confirm deletion. Try again.");
  }).pipe(Effect.scoped, Effect.provide(world(undefined, client)));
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

it.effect("queues follow-ups during a reply and anchors each when it arrives", () =>
  Effect.gen(function* () {
    const { play, events, sent } = yield* openChat;
    yield* Queue.offer(events, { type: "item", seq: 1, item: { type: "user", text: "Hello" } });
    yield* Queue.offer(events, { type: "status", status: "working", queued: [] });

    for (const text of ["First", "Second"]) {
      yield* play.type(box, text);
      yield* play.expect(HtmlLocator.role("button", { name: "Stop" })).toExist();
      yield* play.click(send);
      yield* play.expect(box).toHaveValue("");
    }
    expect(sent).toEqual(["First", "Second"]);
    yield* play.expect(Locator.text("Pending messages: 2")).toExist();

    yield* Queue.offer(events, { type: "item", seq: 2, item: { type: "assistant", text: "Welcome", toolCalls: [] } });
    yield* Queue.offer(events, { type: "item", seq: 3, item: { type: "user", text: "First" } });
    const anchor = Locator.attr("data-scroll-anchor", "true");
    yield* play.expect(anchor).toHaveAttribute("data-message-id", "3");
    yield* play.expect(Locator.text("Pending messages: 1")).toExist();
    yield* Queue.offer(events, { type: "item", seq: 4, item: { type: "user", text: "Second" } });
    yield* play.expect(anchor).toHaveAttribute("data-message-id", "4");
    yield* play.expect(Locator.text("Pending messages: 1")).toBeAbsent();
  }).pipe(Effect.scoped, Effect.provide(world())),
);

it.effect("follows replay to the bottom and anchors only the next submitted message", () =>
  Effect.gen(function* () {
    const { play, events } = yield* openChat;
    const anchor = Locator.attr("data-scroll-anchor", "true");
    yield* Queue.offer(events, { type: "item", seq: 1, item: { type: "user", text: "Hello" } });
    yield* play.expect(log).toHaveText(/Hello/);
    yield* Queue.offer(events, { type: "item", seq: 2, item: { type: "assistant", text: "Welcome", toolCalls: [] } });
    yield* Queue.offer(events, { type: "item", seq: 3, item: { type: "user", text: "More" } });
    yield* play.expect(log).toHaveText(/More/);
    yield* play.expect(anchor).toBeAbsent();

    yield* Queue.offer(events, { type: "item", seq: 4, item: { type: "assistant", text: "Sure", toolCalls: [] } });
    yield* play.type(box, "More");
    yield* play.click(send);
    yield* Queue.offer(events, { type: "item", seq: 5, item: { type: "user", text: "More" } });
    yield* play.expect(anchor).toHaveAttribute("data-message-id", "5");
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

it.effect("matches a search result to its call and links only cited pages on replay", () =>
  Effect.gen(function* () {
    const scene = yield* HtmlScene.make(ChatPageNoDeps, { chatId });
    const call = { id: "call", name: "searchDocuments", input: { query: "Hubble" } };
    const passage = { documentId: "a".repeat(43), title: "NASA", page: 2, text: "Optics", score: 0.9 };
    const output = JSON.stringify([passage, { ...passage, page: 3 }]);

    scene.shared(Language, "en")
      .subscription(chat, hello)
      .expectMount(FollowMessages({ autoScroll: true, peek: 0 }))
      .subscription(chat, received({ type: "status", status: "working", queued: [] }))
      .emitted(ChatEvents.ChangedWorking({ working: true }))
      .subscription(chat, received({ type: "item", seq: 2, item: { type: "assistant", text: "", toolCalls: [call] } }))
      .expect(log).toHaveText(/Searching documents/)
      .subscription(chat, received({ type: "item", seq: 3, item: {
        type: "tool", name: call.name, callId: call.id, isError: false, output,
      } }))
      .subscription(chat, received({ type: "item", seq: 4, item: {
        type: "assistant", toolCalls: [],
        text: `**Optics** (NASA, p. 2) [NASA](https://www.nasa.gov/) [p. 3](/api/documents/${passage.documentId}#page=3)`,
      } }))
      .expect(log).toHaveText(/Searched documents.*Optics/s)
      .expect(HtmlLocator.role("button", { name: "Used 1 source" })).toExist()
      .expect(HtmlLocator.role("link", { name: "p. 2" })).toHaveAttribute("href", `/api/documents/${passage.documentId}#page=2`)
      .expect(HtmlLocator.role("link", { name: "NASA" })).toHaveAttribute("href", "https://www.nasa.gov/")
      .expect(HtmlLocator.role("link", { name: "p. 3" })).toBeAbsent();
  }),
);

it.effect("resolves adjacent references across turns in transcript order", () =>
  Effect.gen(function* () {
    const scene = yield* HtmlScene.make(ChatPageNoDeps, { chatId });
    const call = { id: "search", name: "searchDocuments", input: { query: "Hubble" } };
    const documentId = "a".repeat(43);
    const output = JSON.stringify([27, 30].map((page, i) => ({
      documentId, title: "Hubble", page, text: "Optics", score: 0.9, reference: i + 1,
    })));

    scene.shared(Language, "en")
      .subscription(chat, hello)
      .expectMount(FollowMessages({ autoScroll: true, peek: 0 }))
      .subscription(chat, received({ type: "item", seq: 2, item: { type: "assistant", text: "", toolCalls: [call] } }))
      .subscription(chat, received({ type: "item", seq: 3, item: {
        type: "tool", name: call.name, callId: call.id, isError: false, output,
      } }))
      .subscription(chat, received({ type: "item", seq: 4, item: { type: "assistant", text: "Orbit [1]", toolCalls: [] } }))
      .subscription(chat, received({ type: "item", seq: 5, item: { type: "user", text: "What about [1]?" } }))
      .subscription(chat, received({ type: "live", text: "Optics [1][2]", tools: [] }))
      .expect(HtmlLocator.role("link", { name: "[2]" })).toHaveAttribute("href", `/api/documents/${documentId}#page=30`)
      .subscription(chat, received({ type: "item", seq: 6, item: { type: "assistant", text: "Optics [1][2] [99]", toolCalls: [] } }))
      .expect(HtmlLocator.role("link", { name: "[1]" })).toHaveCount(2)
      .expect(HtmlLocator.role("link", { name: "[2]" })).toHaveAttribute("href", `/api/documents/${documentId}#page=30`)
      .expect(HtmlLocator.role("button", { name: "Used 2 sources" })).toExist()
      .expect(HtmlLocator.role("link", { name: "[2] Hubble, p. 30 (opens in a new tab)" })).toHaveAttribute("href", `/api/documents/${documentId}#page=30`)
      .expect(log).toHaveText(/\[99\]/);
  }),
);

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
