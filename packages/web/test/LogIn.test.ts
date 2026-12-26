import * as Domain from "@alchemy.run/domain";
import { expect, it } from "@effect/vitest";
import { CounterTotalLive } from "@lad2/domain/Counter/CounterTotal.view";
import { Lad2 } from "@lad2/domain/Lad2.model";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import { Session } from "@lad2/domain/Session.middleware";
import { Effect, Layer } from "effect";
import { KeyValueStore } from "effect/persistence";
import { Router } from "effect/ui";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { vi } from "vitest";
import { App } from "#App";
import { AppRoute } from "#routes";

const email = HtmlLocator.role("textbox", { name: "Email" });
const code = HtmlLocator.role("textbox", { name: "Code from the email 1 of 6" });
const name = HtmlLocator.role("textbox", { name: "Full name" });
const main = HtmlLocator.role("main");
const alert = HtmlLocator.role("alert");

const send = "/api/auth/email-otp/send-verification-otp";
const check = "/api/auth/sign-in/email-otp";
const google = "/api/auth/sign-in/social";
const session = "/api/auth/get-session";
const save = "/api/auth/update-user";
const leave = "/api/auth/sign-out";

const ann = { user: { email: "ann@example.com", name: "Ann Lee" } };
const newcomer = { user: { email: "ann@example.com", name: "" } };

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

/**
 * The whole app, opened at `url`, with a server that gives these `answers`, and remembers a login.
 * `asked` is what it was asked to do.
 */
const site = (url: string, answers: Record<string, { readonly status?: number; readonly body?: unknown }> = {}) => {
  const asked: Array<unknown> = [];
  const history = Router.memoryHistory(url);
  server.mockImplementation(async (input, init) => {
    const path = String(input);
    if (init?.method === "POST") asked.push({ path, body: JSON.parse(String(init.body)) });
    const { body: answer = null, status = 200 } = answers[path] ?? {};
    if (path === check && status === 200) answers[session] = { body: answer };
    if (path === leave && status === 200) delete answers[session];
    return Response.json(answer, { status });
  });
  const layer = Layer.mergeAll(
    Router.memory({ routes: AppRoute, history }),
    KeyValueStore.layerMemory,
    Counters,
  ).pipe(Layer.provideMerge(TestHost.layer()));
  return { answers, asked, history, layer };
};

const open = HtmlPlay.make(App, Effect.map(Router.props(AppRoute), ({ route }) => ({ route, language: "en" as const })));

/** Asks for a code, which leads to the page that takes it. */
const openWithCodeSent = Effect.gen(function* () {
  const play = yield* open;
  yield* play.type(email, "ann@example.com");
  yield* play.click("Continue with email");
  return play;
});

it.effect("your address gets a code, and the next page takes it", () => {
  const { asked, history, layer } = site("/login");
  return Effect.gen(function* () {
    const play = yield* open;
    yield* play.type(email, " ann@example.com ");
    yield* play.click("Continue with email");
    expect(asked).toEqual([{ path: send, body: { email: "ann@example.com", type: "sign-in" } }]);
    expect(history.entries()).toEqual(["/login", "/login/code"]);
    yield* play.expect(main).toHaveText(/We sent a 6-digit code to ann@example\.com/);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("half an address is refused without asking the server", () => {
  const { asked, layer } = site("/login");
  return Effect.gen(function* () {
    const play = yield* open;
    yield* play.type(email, "ann@example");
    yield* play.click("Continue with email");
    yield* play.expect(alert).toHaveText("Enter a full email address, such as name@example.com.");
    expect(asked).toEqual([]);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect.each([
  { status: 400, text: "Enter a full email address, such as name@example.com." },
  { status: 429, text: "Too many tries. Wait a minute, then try again." },
  { status: 500, text: "We couldn't send the code. Try again." },
])("when no code was sent, with $status, the page says why", ({ status, text }) => {
  const { history, layer } = site("/login", { [send]: { status } });
  return Effect.gen(function* () {
    const play = yield* openWithCodeSent;
    yield* play.expect(alert).toHaveText(text);
    expect(history.entries()).toEqual(["/login"]);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("a page sends you to the login first, and you're back on it afterwards", () => {
  const { history, layer } = site("/?counter=tea", { [check]: { body: ann } });
  return Effect.gen(function* () {
    const play = yield* openWithCodeSent;
    const next = "next=%2F%3Fcounter%3Dtea";
    expect(history.entries()).toEqual([`/login?${next}`, `/login/code?${next}`]);
    yield* play.type(code, "123456");
    expect(history.entries()).toEqual([`/login?${next}`, "/?counter=tea"]);
    yield* play.expect(main).toHaveText(/Counter: tea/);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("logging out loads the page again", () => {
  const { asked, layer } = site("/", { [session]: { body: ann } });
  const reload = vi.fn();
  vi.stubGlobal("location", { reload });
  return Effect.gen(function* () {
    const play = yield* open;
    yield* play.expect(HtmlLocator.role("banner")).toHaveText(/Ann Lee/);
    yield* play.click("Log out");
    expect(asked).toEqual([{ path: leave, body: {} }]);
    expect(reload).toHaveBeenCalledOnce();
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("when logging out fails, you stay and the page says so", () => {
  const { history, layer } = site("/", { [session]: { body: ann }, [leave]: { status: 500 } });
  return Effect.gen(function* () {
    const play = yield* open;
    yield* play.click("Log out");
    yield* play.expect(alert).toHaveText("We couldn't log you out. Try again.");
    expect(history.entries()).toEqual(["/"]);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("no page shows while it isn't clear who you are", () =>
  Effect.gen(function* () {
    const play = yield* open;
    yield* play.expect(alert).toHaveText("We couldn't reach the server. Reload to try again.");
    yield* play.expect(main).toBeAbsent();
  }).pipe(Effect.scoped, Effect.provide(site("/", { [session]: { status: 500 } }).layer)),
);

it.effect("the right code logs you in, and Back doesn't return to it", () => {
  const { asked, history, layer } = site("/login", { [check]: { body: ann } });
  return Effect.gen(function* () {
    const play = yield* openWithCodeSent;
    yield* play.type(code, "123456");
    expect(asked.at(-1)).toEqual({ path: check, body: { email: "ann@example.com", otp: "123456" } });
    expect(history.entries()).toEqual(["/login", "/"]);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect.each([
  { status: 400, body: { code: "INVALID_OTP" }, text: "That code isn't right. Check it and try again.", over: false },
  { status: 400, body: { code: "OTP_EXPIRED" }, text: "This code has expired.", over: true },
  { status: 403, body: { code: "TOO_MANY_ATTEMPTS" }, text: "Too many wrong codes. This one no longer works.", over: true },
  { status: 429, body: { message: "Too many requests." }, text: "Too many tries. Wait a minute, then try again.", over: false },
  { status: 500, body: null, text: "We couldn't check the code. Try again.", over: false },
])("a refused code: $text", ({ body, over, status, text }) => {
  const { layer } = site("/login", { [check]: { status, body } });
  return Effect.gen(function* () {
    const play = yield* openWithCodeSent;
    yield* play.type(code, "123456");
    yield* play.expect(alert).toHaveText(text);
    yield* play.expect(code).toHaveValue("");
    yield* play.expect(code).toBeDisabled(over);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("a new code takes the place of one that no longer works", () => {
  const { answers, asked, history, layer } = site("/login", { [check]: { status: 400, body: { code: "OTP_EXPIRED" } } });
  return Effect.gen(function* () {
    const play = yield* openWithCodeSent;
    yield* play.type(code, "123456");
    yield* play.click("Send a new code");
    expect(asked.at(-1)).toEqual({ path: send, body: { email: "ann@example.com", type: "sign-in" } });
    yield* play.expect(alert).toBeAbsent();
    yield* play.expect(main).toHaveText(/We sent you a new code\./);
    answers[check] = { body: ann };
    yield* play.type(code, "654321");
    expect(history.entries()).toEqual(["/login", "/"]);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("another email starts over", () => {
  const { history, layer } = site("/login");
  return Effect.gen(function* () {
    const play = yield* openWithCodeSent;
    yield* play.click("Use another email");
    expect(history.entries()).toEqual(["/login", "/login/code", "/login"]);
    yield* play.expect(email).toHaveValue("");
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("the page for the code goes to the start when no code was sent", () => {
  const { history, layer } = site("/login/code");
  return Effect.gen(function* () {
    const play = yield* open;
    yield* play.expect(email).toExist();
    expect(history.entries()).toEqual(["/login"]);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("someone new gives a name first", () => {
  const { answers, asked, history, layer } = site("/login", { [check]: { body: newcomer } });
  return Effect.gen(function* () {
    const play = yield* openWithCodeSent;
    yield* play.type(code, "123456");
    expect(history.entries()).toEqual(["/login", "/login/name"]);
    yield* play.expect(main).toHaveText(/You're creating an account for ann@example\.com/);
    yield* play.type(name, " Ann Lee ");
    answers[session] = { body: ann };
    yield* play.click("Create account");
    expect(asked.at(-1)).toEqual({ path: save, body: { name: "Ann Lee" } });
    expect(history.entries()).toEqual(["/login", "/"]);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("after a reload the page for the name still knows you, and an empty name is refused", () => {
  const { asked, layer } = site("/login/name", { [session]: { body: newcomer } });
  return Effect.gen(function* () {
    const play = yield* open;
    yield* play.expect(main).toHaveText(/You're creating an account for ann@example\.com/);
    yield* play.type(name, "  ");
    yield* play.click("Create account");
    yield* play.expect(alert).toHaveText("Enter your name.");
    expect(asked).toEqual([]);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("when the server is down, the page says so and keeps the name you typed", () => {
  const { answers, layer } = site("/login/name", { [session]: { body: newcomer }, [save]: { status: 500 } });
  return Effect.gen(function* () {
    const play = yield* open;
    yield* play.type(name, "Ann Lee");
    answers[session] = { status: 500 };
    yield* play.click("Create account");
    yield* play.expect(alert).toHaveText("We couldn't save your name. Try again.");
    yield* play.expect(name).toHaveValue("Ann Lee");
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("the page for the name goes to the start when nobody is logged in", () => {
  const { history, layer } = site("/login/name");
  return Effect.gen(function* () {
    const play = yield* open;
    yield* play.expect(email).toExist();
    expect(history.entries()).toEqual(["/login"]);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("it does so too when you were logged out while typing", () => {
  const { answers, history, layer } = site("/login/name", { [session]: { body: newcomer }, [save]: { status: 401 } });
  return Effect.gen(function* () {
    const play = yield* open;
    yield* play.type(name, "Ann Lee");
    delete answers[session];
    yield* play.click("Create account");
    expect(history.entries()).toEqual(["/login"]);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("the Google button takes you to Google, which sends you back here", () => {
  const { asked, history, layer } = site("/login?next=%2Fui", { [google]: { body: { url: "https://accounts.google.com/lad2" } } });
  return Effect.gen(function* () {
    const play = yield* open;
    yield* play.click("Continue with Google");
    expect(history.loaded()).toEqual(["https://accounts.google.com/lad2"]);
    const back = "/login?next=%2Fui";
    expect(asked).toEqual([
      { path: google, body: { provider: "google", callbackURL: back, errorCallbackURL: back, disableRedirect: true } },
    ]);
  }).pipe(Effect.scoped, Effect.provide(layer));
});

it.effect("back from Google without being logged in, the page says so", () =>
  Effect.gen(function* () {
    const play = yield* open;
    yield* play.expect(alert).toHaveText("Google didn't log you in. Try again, or use your email.");
  }).pipe(Effect.scoped, Effect.provide(site("/login?error=access_denied").layer)),
);
