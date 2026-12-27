import { Memory } from "@alchemy.run/better-auth";
import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Domain from "@alchemy.run/domain";
import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import * as NodeWS from "@effect/platform-node/NodeWS";
import { expect, it, vi } from "@effect/vitest";
import { CounterId } from "@lad2/domain/Counter/Counter.id";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import { Lad2Test } from "@lad2/domain/testing";
import { RuntimeContext } from "alchemy";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Cookies from "effect/http/Cookies";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as HttpServer from "effect/http/HttpServer";
import { HttpServerRequest } from "effect/http/HttpServerRequest";
import * as Layer from "effect/Layer";
import * as Queue from "effect/Queue";
import * as Schema from "effect/Schema";
import * as Socket from "effect/socket/Socket";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { Auth } from "../src/Auth.ts";
import { Mail } from "../src/Mail.ts";
import { SessionLive } from "../src/Session.ts";

const env = { SITE_URL: "https://lad2.test", GOOGLE_CLIENT_ID: "lad2", GOOGLE_CLIENT_SECRET: "a-test-secret" };

// A real server on a free port. Users, sessions and counters are in memory, gone when the test ends.
// Tests can ask `Auth` too.
const site = (mail: Layer.Layer<Mail>) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const auth = yield* Auth;
      const api = yield* Lad2Api;
      return HttpServer.serve()(
        Effect.gen(function* () {
          const { url } = yield* HttpServerRequest;
          return yield* url.startsWith("/api/auth/") ? auth.fetch : api.fetch;
        }).pipe(Effect.provide(RuntimeContext.phantom)),
      );
    }),
  ).pipe(
    Layer.provide([SessionLive, Lad2Test]),
    Layer.provideMerge(Auth.layer({ secret: "a-test-secret-a-test-secret-a-test-secret" })),
    Layer.provide([Memory(), mail]),
    Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown(env))),
    Layer.provideMerge(NodeHttpServer.layerTest),
  );

// Keeps the last mail to each address, instead of sending it.
const inbox = new Map<string, { readonly subject: string; readonly text: string }>();
const World = site(
  Layer.succeed(Mail, { send: ({ subject, text, to }) => Effect.sync(() => void inbox.set(to, { subject, text })) }),
);

/** `visitor` is the address Cloudflare saw the request come from. */
const post = (path: string, body: object, visitor = "192.0.2.1") =>
  HttpClient.execute(
    HttpClientRequest.post(`/api/auth${path}`, { headers: { "cf-connecting-ip": visitor } }).pipe(
      HttpClientRequest.bodyJsonUnsafe(body),
    ),
  );

const askForCode = (email: string, visitor?: string) =>
  post("/email-otp/send-verification-otp", { email, type: "sign-in" }, visitor);

const logIn = (email: string, otp: string, visitor?: string) => post("/sign-in/email-otp", { email, otp }, visitor);

/** Asks for a code, and reads it from the mail. */
const mailedCode = Effect.fn(function* (email: string) {
  expect((yield* askForCode(email)).status).toBe(200);
  const code = /\b\d{6}\b/.exec(inbox.get(email)?.text ?? "")?.[0];
  return code ?? (yield* Effect.die(`no code in the mail to ${email}`));
});

it.live("without a cookie, nobody is logged in", () =>
  Effect.gen(function* () {
    const response = yield* HttpClient.get("/api/auth/get-session");
    expect(response.status).toBe(200);
    // As text: Effect also reads an empty answer as null.
    expect(yield* response.text).toBe("null");
    const auth = yield* Auth;
    expect(yield* auth.getSession(new Headers())).toBeNull();
  }).pipe(Effect.provide([World, RuntimeContext.phantom])),
);

it.live("the login cookie only travels over https", () =>
  Effect.gen(function* () {
    // Logging out clears the cookie, and so shows how it is marked.
    const response = yield* HttpClient.post("/api/auth/sign-out");
    const cookie = response.cookies.cookies.find(({ name }) => name.endsWith("session_token"));
    expect(cookie).toMatchObject({ options: { secure: true } });
  }).pipe(Effect.provide(World)),
);

const LoggedIn = Schema.Struct({ user: Schema.Struct({ id: Schema.String }) });

it.live("the code from the mail logs you in, once", () =>
  Effect.gen(function* () {
    const code = yield* mailedCode("ann@example.com");
    const login = yield* logIn("ann@example.com", code);
    expect(login.status).toBe(200);

    const auth = yield* Auth;
    const { user } = yield* HttpClientResponse.schemaBodyJson(LoggedIn)(login);
    const cookie = Cookies.toCookieHeader(login.cookies);
    expect((yield* auth.getSession(new Headers({ cookie })))?.user.id).toBe(user.id);

    const session = yield* HttpClient.get("/api/auth/get-session", { headers: { cookie } });
    expect(yield* session.json).toMatchObject({ user: { email: "ann@example.com", name: "" } });

    expect((yield* logIn("ann@example.com", code)).status).toBe(400);
  }).pipe(Effect.provide([World, RuntimeContext.phantom])),
);

it.live("someone new has no name, until they give one", () =>
  Effect.gen(function* () {
    const first = yield* logIn("new@example.com", yield* mailedCode("new@example.com"));
    expect(yield* first.json).toMatchObject({ user: { email: "new@example.com", name: "" } });

    const saved = yield* HttpClient.execute(
      HttpClientRequest.post("/api/auth/update-user", {
        headers: { cookie: Cookies.toCookieHeader(first.cookies), origin: env.SITE_URL },
      }).pipe(HttpClientRequest.bodyJsonUnsafe({ name: "Ann Lee" })),
    );
    expect(saved.status).toBe(200);

    const second = yield* logIn("new@example.com", yield* mailedCode("new@example.com"));
    expect(yield* second.json).toMatchObject({ user: { email: "new@example.com", name: "Ann Lee" } });
  }).pipe(Effect.provide(World)),
);

it.live("after 3 wrong codes, the right one is refused too", () =>
  Effect.gen(function* () {
    const code = yield* mailedCode("bob@example.com");
    const wrong = code === "000000" ? "111111" : "000000";
    for (let tries = 0; tries < 3; tries++) {
      expect(yield* (yield* logIn("bob@example.com", wrong)).json).toMatchObject({ code: "INVALID_OTP" });
    }
    // From another visitor, as this one is out of tries for a minute.
    const right = yield* logIn("bob@example.com", code, "192.0.2.2");
    expect(yield* right.json).toMatchObject({ code: "TOO_MANY_ATTEMPTS" });
  }).pipe(Effect.provide(World)),
);

it.live("a code works for 5 minutes", () =>
  Effect.gen(function* () {
    vi.useFakeTimers({ toFake: ["Date"] });
    const intime = yield* mailedCode("intime@example.com");
    const late = yield* mailedCode("late@example.com");
    vi.advanceTimersByTime(4 * 60_000 + 50_000);
    expect((yield* logIn("intime@example.com", intime)).status).toBe(200);
    vi.advanceTimersByTime(11_000);
    expect(yield* (yield* logIn("late@example.com", late)).json).toMatchObject({ code: "OTP_EXPIRED" });
  }).pipe(Effect.ensuring(Effect.sync(() => vi.useRealTimers())), Effect.provide(World)),
);

// Stands in for Google, which says who came back: always Ann.
const ann = { sub: "g-1", email: "ann@example.com", email_verified: true, name: "Ann Lee" };
const idToken = ["{}", JSON.stringify(ann), ""].map((part) => Buffer.from(part).toString("base64url")).join(".");
const realFetch = globalThis.fetch;
vi.stubGlobal("fetch", (url: string | URL, init?: RequestInit) =>
  String(url).startsWith("https://oauth2.googleapis.com/")
    ? Promise.resolve(Response.json({ access_token: "a-token", id_token: idToken }))
    : realFetch(url, init),
);

/** The login page we ask to be sent back to. */
const back = "/login?next=%2Fui";

/** Goes to Google, and comes back with its `answer`. */
const viaGoogle = Effect.fn(function* (answer: { readonly code: string } | { readonly error: string }) {
  const start = yield* post("/sign-in/social", { provider: "google", callbackURL: back, errorCallbackURL: back });
  const google = new URL(((yield* start.json) as { readonly url: string }).url);
  expect(google.searchParams.get("redirect_uri")).toBe("https://lad2.test/api/auth/callback/google");
  return yield* HttpClient.get("/api/auth/callback/google", {
    urlParams: { ...answer, state: google.searchParams.get("state") ?? "" },
    headers: { cookie: Cookies.toCookieHeader(start.cookies) },
  }).pipe(Effect.provideService(FetchHttpClient.RequestInit, { redirect: "manual" }));
});

it.live("Google logs you in, with the name it knows", () =>
  Effect.gen(function* () {
    const answer = yield* viaGoogle({ code: "from-google" });
    expect(answer.headers.location).toBe(back);
    const session = yield* HttpClient.get("/api/auth/get-session", {
      headers: { cookie: Cookies.toCookieHeader(answer.cookies) },
    });
    expect(yield* session.json).toMatchObject({ user: { email: "ann@example.com", name: "Ann Lee" } });
  }).pipe(Effect.provide(World)),
);

it.live("if you cancel at Google, you're back at the login page", () =>
  Effect.gen(function* () {
    const answer = yield* viaGoogle({ error: "access_denied" });
    expect(answer.headers.location).toBe(`${back}&error=access_denied`);
  }).pipe(Effect.provide(World)),
);

it.live("one visitor gets 3 codes a minute, and doesn't use up anyone else's", () =>
  Effect.gen(function* () {
    for (let asked = 0; asked < 3; asked++) {
      expect((yield* askForCode("ann@example.com")).status).toBe(200);
    }
    expect((yield* askForCode("ann@example.com")).status).toBe(429);
    expect((yield* askForCode("bob@example.com", "192.0.2.2")).status).toBe(200);
  }).pipe(Effect.provide(World)),
);

it.live("the mail is in the language chosen on the site, else in the browser's, else in English", () =>
  Effect.gen(function* () {
    const mailWith = Effect.fn(function* (email: string, headers: Record<string, string>) {
      const request = HttpClientRequest.post("/api/auth/email-otp/send-verification-otp", { headers });
      const response = yield* HttpClient.execute(request.pipe(HttpClientRequest.bodyJsonUnsafe({ email, type: "sign-in" })));
      expect(response.status).toBe(200);
      return inbox.get(email);
    });
    const chosen = yield* mailWith("ann@example.com", { cookie: "theme=dark; language=uk", "accept-language": "en-US,en" });
    const code = /^Ваш код для входу: (\d{6})$/.exec(chosen?.subject ?? "")?.[1];
    expect(chosen?.text).toBe(`${code} — ваш код для входу. Він діє 5 хвилин.\n\nНе запитували код? Просто проігноруйте цей лист.`);
    const browser = yield* mailWith("bob@example.com", { "accept-language": "uk-UA,uk;q=0.9,en;q=0.8" });
    expect(browser?.subject).toMatch(/^Ваш код для входу: \d{6}$/);
    const neither = yield* mailWith("cat@example.com", { "accept-language": "de-DE,de;q=0.9" });
    expect(neither?.subject).toMatch(/^Your login code: \d{6}$/);
  }).pipe(Effect.provide(World)),
);

it.live("if the mail can't be sent, asking for a code fails", () =>
  Effect.gen(function* () {
    expect((yield* askForCode("ann@example.com")).status).toBe(500);
  }).pipe(
    Effect.provide(
      site(
        Layer.succeed(Mail, {
          send: () => Effect.fail(new Cloudflare.Email.SendEmailError({ message: "over the daily limit" })),
        }),
      ),
    ),
  ),
);

/** The counters, for a browser with this cookie. */
const counters = (cookie: string) =>
  Lad2Api.client.pipe(
    Effect.provide(Domain.protocolHttp("")),
    Effect.updateService(HttpClient.HttpClient, HttpClient.mapRequest(HttpClientRequest.setHeader("cookie", cookie))),
  );

const counterId = CounterId.make("c-1");

it.live("without a login, nobody changes or sees a counter", () =>
  Effect.gen(function* () {
    const { IncrementCounter, CounterTotal } = yield* counters("");
    expect(yield* Effect.flip(IncrementCounter({ counterId }))).toMatchObject({ _tag: "Unauthorized" });
    expect(yield* Effect.flip(CounterTotal.get(counterId))).toMatchObject({ _tag: "Unauthorized" });
  }).pipe(Effect.scoped, Effect.provide(World)),
);

it.live("logged in, you do, until you log out", () =>
  Effect.gen(function* () {
    const login = yield* logIn("ann@example.com", yield* mailedCode("ann@example.com"));
    const cookie = Cookies.toCookieHeader(login.cookies);
    const { IncrementCounter, CounterTotal } = yield* counters(cookie);
    const { reply, stream, version } = yield* IncrementCounter({ counterId });
    expect(reply.count).toBe(1);
    expect(yield* CounterTotal.get(counterId, { atLeast: { stream, version } })).toMatchObject({ count: 1 });

    yield* HttpClient.post("/api/auth/sign-out", { headers: { cookie, origin: env.SITE_URL } });
    expect(yield* Effect.flip(IncrementCounter({ counterId }))).toMatchObject({ _tag: "Unauthorized" });
  }).pipe(Effect.scoped, Effect.provide(World)),
);

// Only what happens while you're logged in: this in-memory server never answers a WebSocket it refuses.
it.effect("an open count is checked again every 5 minutes, and misses nothing", () =>
  Effect.gen(function* () {
    const login = yield* logIn("ann@example.com", yield* mailedCode("ann@example.com"));
    const cookie = Cookies.toCookieHeader(login.cookies);
    const connect = yield* Socket.WebSocketConstructor;
    let checks = 0;
    const { CounterTotal } = yield* HttpServer.addressFormattedWith((address) =>
      Lad2Api.client.pipe(
        Effect.provide(Domain.protocolWebSocket(address)),
        Effect.provideService(Socket.WebSocketConstructor, (url) => {
          checks++;
          return connect(url, { headers: { cookie } });
        }),
      ),
    );
    const seen = yield* Queue.unbounded<number | undefined>();
    yield* CounterTotal.watch(counterId).pipe(
      Stream.runForEach(({ state }) => Queue.offer(seen, state?.count)),
      Effect.forkScoped,
    );
    expect(yield* Queue.take(seen)).toBe(undefined);
    expect(checks).toBe(1);

    yield* TestClock.adjust("5 minutes");
    yield* (yield* counters(cookie)).IncrementCounter({ counterId });
    expect(yield* Queue.take(seen)).toBe(1);
    expect(checks).toBe(2);
  }).pipe(Effect.scoped, Effect.provide([World, NodeWS.layerWebSocketConstructor])),
);
