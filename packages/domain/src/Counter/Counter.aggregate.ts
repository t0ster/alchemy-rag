import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { CounterId } from "./Counter.id.ts";
import { AlreadyZero, CounterDecremented, DecrementCounter } from "./DecrementCounter.command.ts";
import { CounterIncremented, IncrementCounter } from "./IncrementCounter.command.ts";

export class Counter extends Domain.Aggregate("Counter", {
  id: CounterId,
  state: Schema.Struct({ count: Schema.Int }),
  initial: { count: 0 },
  invariants: {
    NeverNegative: (counter) => counter.count >= 0,
  },
  commands: [IncrementCounter, DecrementCounter],
  keyOf: (cmd) => cmd.counterId,
  decide: {
    IncrementCounter: (counter) => [new CounterIncremented({ countAfter: counter.count + 1 })],
    DecrementCounter: (counter) =>
      counter.count <= 0
        ? new AlreadyZero()
        : [new CounterDecremented({ countAfter: counter.count - 1 })],
  },
  evolve: {
    CounterIncremented: (_, e) => ({ count: e.countAfter }),
    CounterDecremented: (_, e) => ({ count: e.countAfter }),
  },
  reply: {
    IncrementCounter: (counter) => ({ count: counter.count }),
    DecrementCounter: (counter) => ({ count: counter.count }),
  },
}) {}
