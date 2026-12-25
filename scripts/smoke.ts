import * as Domain from "@alchemy.run/domain";
import { CounterId } from "@lad2/domain/Counter/Counter.id";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";

const url = process.argv[2] ?? "http://10.0.2.1:1337/api";

const program = Effect.gen(function* () {
  const lad2 = yield* Lad2Api.client;
  const counterId = CounterId.make("smoke");
  const receipt = yield* lad2.IncrementCounter({ counterId });
  const total = yield* lad2.CounterTotal.get(counterId, { atLeast: { stream: receipt.stream, version: receipt.version } });
  yield* Effect.log("incremented", { reply: receipt.reply, view: total });
});

await Effect.runPromise(
  program.pipe(
    Effect.scoped,
    Effect.provide(Domain.protocolHttp(url).pipe(Layer.provide(FetchHttpClient.layer))),
  ),
);
