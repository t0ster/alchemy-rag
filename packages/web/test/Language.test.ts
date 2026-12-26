import * as Domain from "@alchemy.run/domain";
import { expect, it } from "@effect/vitest";
import { CounterTotalLive } from "@lad2/domain/Counter/CounterTotal.view";
import { Lad2 } from "@lad2/domain/Lad2.model";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import { Session } from "@lad2/domain/Session.middleware";
import type { Language } from "@lad2/texts/Language";
import { Effect, Layer } from "effect";
import { KeyValueStore } from "effect/persistence";
import { Router } from "effect/ui";
import type { HtmlHead } from "effect/ui/html";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { vi } from "vitest";
import { App } from "#App";
import { AppRoute } from "#routes";

const Counters = Lad2Api.layerClientInProcess.pipe(
  Layer.provide(Lad2.layer(CounterTotalLive).pipe(Layer.provide(Domain.InMemory))),
  // Lets everyone in: the server package tests the lock.
  Layer.provide(Layer.succeed(Session, (effect) => effect)),
);

// better-auth's client keeps the `fetch` it finds when it loads, so this one has to be there before it.
const server = vi.hoisted(() => {
  const server = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", server);
  return server;
});

/** The whole app, opened at `url`, by this person or by nobody. Everything else the server is asked works. */
const site = (url: string, user: { readonly email: string; readonly name: string } | null = null) => {
  server.mockImplementation(async (input) =>
    Response.json(String(input) === "/api/auth/get-session" && user !== null ? { user } : null),
  );
  return Layer.mergeAll(
    Router.memory({ routes: AppRoute, history: Router.memoryHistory(url) }),
    KeyValueStore.layerMemory,
    Counters,
  ).pipe(Layer.provideMerge(TestHost.layer()));
};

/** The app, for a visitor who starts in `language`. */
const openIn = (language: Language) =>
  HtmlPlay.make(App, Effect.map(Router.props(AppRoute), ({ route }) => ({ route, language })));

const ann = { email: "ann@example.com", name: "Ann Lee" };

/** Names and addresses, which stay as they are in every language. */
const names = /^(Google|lad2|main|Ann|Lee|name@example\.com|ann@example\.com)$/;

const latinIn = (text = "") => (text.match(/[A-Za-z][\w@.-]*\w/g) ?? []).filter((word) => !names.test(word));

/** Every word in Latin letters that a visitor can see, or hear from a screen reader. */
const latin = (node: TestHost.TestNode): ReadonlyArray<string> => {
  if (node.tag === undefined) return latinIn(node.text);
  if (node.attrs["hidden"] !== undefined) return [];
  const heard = ["aria-label", "placeholder", "title", "alt"].flatMap((name) => latinIn(node.attrs[name]));
  return [...heard, ...node.children.flatMap(latin)];
};

/** The page and its title are in Ukrainian, with no word of English left, and the page says so. */
const expectUkrainian = (root: TestHost.TestRoot<unknown, never, unknown, never>) => {
  const head = root.head<HtmlHead.HtmlHead>();
  expect(root.text()).toMatch(/[а-яіїєґ]{3}/i);
  expect(latin(root.container)).toEqual([]);
  expect(latinIn(head.title)).toEqual([]);
  // So that a screen reader reads it with a Ukrainian voice.
  expect(head.html.lang).toBe("uk");
};

it.effect.each([
  { page: "/login", user: null },
  { page: "/login?error=access_denied", user: null },
  { page: "/login/name", user: { ...ann, name: "" } },
  { page: "/", user: ann },
  { page: "/no-such-page", user: ann },
])("no English is left on the Ukrainian $page", ({ page, user }) =>
  Effect.gen(function* () {
    const play = yield* openIn("uk");
    yield* play.expect(HtmlLocator.role("main")).toExist();
    expectUkrainian(play.root);
  }).pipe(Effect.scoped, Effect.provide(site(page, user))),
);

it.effect("no English is left on the Ukrainian page for the code", () =>
  Effect.gen(function* () {
    const play = yield* openIn("uk");
    yield* play.type(HtmlLocator.role("textbox", { name: "Електронна пошта" }), "ann@example.com");
    yield* play.click("Продовжити з поштою");
    yield* play.expect(HtmlLocator.role("textbox", { name: "Код із листа, цифра 1 з 6" })).toExist();
    expectUkrainian(play.root);
  }).pipe(Effect.scoped, Effect.provide(site("/login"))),
);
