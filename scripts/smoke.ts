import * as Domain from "@alchemy.run/domain";
import { ChatId } from "@lad2/domain/Chat/Chat.id";
import { CounterId } from "@lad2/domain/Counter/Counter.id";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";

const url = process.argv[2] ?? new URL("/api", process.env.SITE_URL).href;

const AuthOk = Schema.Struct({ ok: Schema.Literal(true) });

const program = Effect.gen(function* () {
  yield* HttpClient.get(`${url}/auth/ok`).pipe(Effect.flatMap(HttpClientResponse.schemaBodyJson(AuthOk)));
  yield* Effect.log("login answers");

  const lad2 = yield* Lad2Api.client;
  // Nobody is logged in here, so the right answer is a refusal.
  yield* lad2.IncrementCounter({ counterId: CounterId.make("smoke") }).pipe(
    Effect.flip,
    Effect.filterOrFail(({ _tag }) => _tag === "Unauthorized"),
  );
  yield* Effect.log("counters answer, and need a login");

  yield* lad2.StartChat({ chatId: ChatId.make(crypto.randomUUID()), text: "Hello" }).pipe(
    Effect.flip,
    Effect.filterOrFail(({ _tag }) => _tag === "Unauthorized"),
  );
  yield* Effect.log("chats answer, and need a login");

  yield* HttpClient.get(`${url}/chats/${crypto.randomUUID()}`).pipe(
    Effect.flatMap(HttpClientResponse.filterStatus((status) => status === 401)),
  );
  yield* Effect.log("chat socket needs a login");
});

await Effect.runPromise(
  program.pipe(
    Effect.scoped,
    Effect.provide(Domain.protocolHttp(url).pipe(Layer.provideMerge(FetchHttpClient.layer))),
  ),
);
