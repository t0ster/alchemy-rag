import * as Domain from "@alchemy.run/domain";
import * as Schema from "effect/Schema";
import { Counter } from "./Counter.aggregate.ts";

export class CounterTotal extends Domain.View(
  "CounterTotal",
  {
    from: [Counter],
    key: Counter,
    state: Schema.Struct({ count: Schema.Int }),
    initial: { count: 0 },
    evolve: {
      CounterIncremented: (_, e) => ({ count: e.countAfter }),
      CounterDecremented: (_, e) => ({ count: e.countAfter }),
    },
  },
  { description: "A counter's current count." },
) {}
