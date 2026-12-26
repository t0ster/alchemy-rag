import * as Domain from "@alchemy.run/domain";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { Session } from "../Session.middleware.ts";
import { Counter } from "./Counter.aggregate.ts";

export class CounterTotal extends Domain.View(
  "CounterTotal",
  {
    from: [Counter],
    key: Counter,
    middleware: [Session],
    state: Schema.Struct({ count: Schema.Int }),
    initial: { count: 0 },
    evolve: {
      CounterIncremented: (_, e) => ({ count: e.countAfter }),
      CounterDecremented: (_, e) => ({ count: e.countAfter }),
    },
  },
  { description: "A counter's current count." },
) {}

/** Everyone shares the counters, so whoever is logged in may read any of them. */
export const CounterTotalLive = CounterTotal.toLayer(Effect.succeed(() => Effect.void));
