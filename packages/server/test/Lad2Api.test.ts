import * as Domain from "@alchemy.run/domain";
import { expect, it } from "@effect/vitest";
import { CounterId } from "@lad2/domain/Counter/Counter.id";
import { CounterTotalLive } from "@lad2/domain/Counter/CounterTotal.view";
import { Lad2 } from "@lad2/domain/Lad2.model";
import { Lad2Api } from "@lad2/domain/Lad2Api.api";
import { Session } from "@lad2/domain/Session.middleware";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

// Lets everyone in: what happens without a login is tested in Auth.test.ts.
const World = Layer.merge(
  Lad2.layer(CounterTotalLive).pipe(Layer.provide(Domain.InMemory)),
  Layer.succeed(Session, (effect) => effect),
);

it.live("a client counts, and reads its own write", () =>
  Effect.gen(function* () {
    const lad2 = yield* Lad2Api.clientInProcess;
    const counterId = CounterId.make("c-1");
    const receipt = yield* lad2.IncrementCounter({ counterId });
    expect(receipt.reply.count).toBe(1);
    const total = yield* lad2.CounterTotal.get(counterId, { atLeast: { stream: receipt.stream, version: receipt.version } });
    expect(total?.count).toBe(1);
  }).pipe(Effect.scoped, Effect.provide(World)),
);
